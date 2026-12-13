'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createOptionMenu } = require('../../src/ui/menu.js');

function fixture(align) {
  const events = () => {
    const handlers = {};
    return {
      addEventListener(type, handler) { handlers[type] = handler; },
      fire(type, props) {
        let prevented = false;
        handlers[type]({ type, ...props, preventDefault() { prevented = true; } });
        return prevented;
      },
    };
  };
  const view = { ...events(), innerWidth: 400, innerHeight: 600 };
  const ownerDocument = { defaultView: view };
  const rect = { left: 170, right: 260, top: 100, bottom: 140 };
  const button = () => ({
    closest() { return this; },
    setAttribute(name, value) { this[name] = value; },
    getBoundingClientRect: () => rect,
    focus() { ownerDocument.activeElement = this; },
  });
  const trigger = button(), main = button(), options = [button(), button(), button()];
  const triggers = events(), practicePane = events(), selections = [];
  const menu = {
    ...events(), ownerDocument, open: false,
    style: { setProperty(key, value) { this[key] = value; } },
    matches() { return this.open; },
    showPopover() { this.open = true; },
    hidePopover() { this.fire('beforetoggle', { newState: 'closed' }); this.open = false; },
    getBoundingClientRect: () => ({ width: 200, height: 150 }),
    querySelector: () => options[1],
    querySelectorAll: () => options,
  };
  const control = createOptionMenu({
    $: id => ({ menu, practicePane })[id], id: 'menu', triggers, align,
    render: () => 'options',
    select(source, option) {
      selections.push([source, option]);
      if (align === 'right') return main;
    },
  });
  return { view, rect, trigger, triggers, main, options, menu, control, practicePane, selections };
}

test('both option menus support keyboard navigation and restore focus on selection or Escape', () => {
  for (const align of ['left', 'right']) {
    const { trigger, triggers, main, options, menu, selections } = fixture(align);
    const key = key => menu.fire('keydown', { key });
    assert.ok(triggers.fire('keydown', { key: 'ArrowDown', target: trigger }));
    assert.equal(trigger['aria-expanded'], 'true');
    assert.equal(menu.ownerDocument.activeElement, options[1]);
    for (const [name, index] of [['Home', 0], ['ArrowUp', 2], ['ArrowDown', 0], ['End', 2]]) {
      assert.ok(key(name));
      assert.equal(menu.ownerDocument.activeElement, options[index]);
    }
    assert.ok(key('Escape'));
    assert.equal(trigger['aria-expanded'], 'false');
    assert.equal(menu.ownerDocument.activeElement, trigger);
    triggers.fire('click', { target: trigger });
    menu.fire('click', { target: options[2] });
    assert.deepEqual(selections, [[trigger, options[2]]]);
    assert.equal(menu.ownerDocument.activeElement, align === 'right' ? main : trigger);
    triggers.fire('click', { target: trigger });
    assert.equal(key('Tab'), false);
    assert.equal(menu.open, false);
  }
});

test('option menus stay aligned on scroll and resize and suppress a second click after dismissal', () => {
  for (const align of ['left', 'right']) {
    const { view, rect, trigger, triggers, menu, practicePane, control } = fixture(align);
    const click = () => triggers.fire('click', { target: trigger });
    click();
    assert.equal(menu.style['--choice-left'], align === 'right' ? '60px' : '170px');
    assert.equal(menu.style['--choice-top'], '146px');
    Object.assign(rect, { top: 500, bottom: 540 });
    practicePane.fire('scroll');
    assert.equal(menu.style['--choice-top'], '344px');
    view.innerWidth = 250;
    view.fire('resize');
    assert.equal(menu.style['--choice-left'], '42px');
    menu.hidePopover();
    click();
    assert.equal(menu.open, false);
    click();
    assert.equal(menu.open, true);
    control.close();
    assert.equal(trigger['aria-expanded'], 'false');
  }
});
