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
  function updatePageButtons({ lessons, index }) {
    for (const button of document.querySelectorAll('[data-page-step]')) {
      button.disabled = index < 0 || !lessons[index + Number(button.dataset.pageStep)];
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
    choose(q.id, true);
  }
  for (const button of document.querySelectorAll('[data-page-step]')) {
    button.addEventListener('click', () => {
      const { lessons, index } = navigation(pendingPage?.q);
      const next = lessons[index + Number(button.dataset.pageStep)];
      if (index >= 0 && next) turnPage(next);
    });
  }
  return { cancelPendingPage, updatePageButtons, renderPicture };
}

function enablePageShortcuts({ $, isDragging }) {
  document.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (isDragging() || document.querySelector('dialog[open]') || event.target.isContentEditable ||
        event.target.closest?.('select, input, textarea, [role="tablist"]')) return;
    event.preventDefault();
    if (!event.repeat) $(event.key === 'ArrowRight' ? 'next' : 'previous').click();
  });
}
