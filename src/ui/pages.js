'use strict';

// Only the current illustration and its neighbours stay decoded. A later page
// request or a filter change can supersede an in-flight image decode.
function createPageNavigation({ $, session, choose, preparePicture }) {
  const { getQ, usingLists, navigation } = session;
  const pictures = new Map();
  let pendingPage = null;
  function cancelPendingPage() { pendingPage = null; }
  function renderPicture(q) {
    const { lessons, index } = navigation();
    const nearby = [q, lessons[index + 1], lessons[index - 1]].filter(Boolean);
    for (const id of pictures.keys()) {
      if (!nearby.some(item => item.id === id)) pictures.delete(id);
    }
    for (const item of nearby) {
      if (!pictures.has(item.id)) pictures.set(item.id, preparePicture(item));
    }
    const scene = $('pictureScene'), element = pictures.get(q.id).element;
    if (scene.firstElementChild !== element) scene.replaceChildren(element);
  }
  function neighbour({ lessons, index, setIndex }, step) {
    if (index < 0) return;
    const inSet = lessons[index + step];
    const { mini, sets } = session.getCourse();
    if (inSet || !mini) return inSet;
    return sets[setIndex + step]?.at(step > 0 ? 0 : -1);
  }
  function updatePageButtons(position) {
    for (const button of document.querySelectorAll('[data-page-step]')) {
      button.disabled = !neighbour(position, Number(button.dataset.pageStep));
    }
  }
  async function turnPage(q) {
    if (usingLists()) {
      if (pendingPage && q === getQ()) {
        pendingPage = null;
        updatePageButtons(navigation());
        return;
      }
      const picture = pictures.get(q.id) ?? preparePicture(q);
      const request = { q };
      pendingPage = request;
      if (picture.decoding) {
        updatePageButtons(navigation(q));
        await picture.decoding;
        if (pendingPage !== request) return;
      }
      pictures.set(q.id, picture);
    }
    // Listening starts at the play controls, above the four pictures.
    choose(q.id, !session.listening());
  }
  for (const button of document.querySelectorAll('[data-page-step]')) {
    button.addEventListener('click', () => {
      const next = neighbour(navigation(pendingPage?.q), Number(button.dataset.pageStep));
      if (next) turnPage(next);
    });
  }
  return { cancelPendingPage, updatePageButtons, renderPicture };
}

function enablePageShortcuts({ $, isDragging }) {
  document.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (isDragging() || document.querySelector('dialog[open], #choiceMenu:popover-open, #speechSpeedMenu:popover-open') || event.target.isContentEditable ||
        event.target.closest?.('select, input, textarea, [role="tablist"], [role="listbox"]')) return;
    event.preventDefault();
    if (!event.repeat) $(event.key === 'ArrowRight' ? 'next' : 'previous').click();
  });
}
