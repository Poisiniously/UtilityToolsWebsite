export function createToolModal({
  popup,
  iframe,
  spinner,
  newTabBtn,
  fullscreenBtn,
  closeBtn,
}) {
  let currentToolUrl = '';

  function open(url, title = 'Utility tool') {
    currentToolUrl = url;

    spinner.style.opacity = '1';
    spinner.style.visibility = 'visible';
    iframe.style.opacity = '0';
    iframe.title = title;

    document.body.classList.add('modal-open');
    iframe.src = url;
    popup.classList.add('open');
  }

  function close() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }

    popup.classList.remove('fullscreen-mode', 'open');
    fullscreenBtn.textContent = '🗖';
    document.body.classList.remove('modal-open');

    iframe.src = '';
    currentToolUrl = '';
  }

  function openInNewTab() {
    if (!currentToolUrl) return;
    window.open(currentToolUrl, '_blank', 'noopener,noreferrer');
    close();
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      popup
        .requestFullscreen()
        .then(() => {
          fullscreenBtn.textContent = '🗗';
          popup.classList.add('fullscreen-mode');
        })
        .catch(() => {
          popup.classList.toggle('fullscreen-mode');
          fullscreenBtn.textContent = popup.classList.contains('fullscreen-mode') ? '🗗' : '🗖';
        });
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  iframe.addEventListener('load', () => {
    if (iframe.src && currentToolUrl !== '') {
      spinner.style.opacity = '0';
      spinner.style.visibility = 'hidden';
      iframe.style.opacity = '1';
    }
  });

  newTabBtn.addEventListener('click', openInNewTab);
  fullscreenBtn.addEventListener('click', toggleFullscreen);
  closeBtn.addEventListener('click', close);

  popup.addEventListener('click', (event) => {
    if (event.target === popup) close();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && popup.classList.contains('open')) {
      close();
    }
  });

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
      popup.classList.remove('fullscreen-mode');
      fullscreenBtn.textContent = '🗖';
    }
  });

  return { open, close };
}
