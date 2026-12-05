// Shared by desktop and mobile. Source Markdown is always escaped before formatting.
window.PlantGuides = (() => {
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function inline(text) {
    // Display the degree notation in the supplied document without changing source data.
    text = text.replace(/\$(\d+)\\text\{--\}(\d+)\^\\circ\$/g, '$1–$2°')
      .replace(/\$(\d+)\^\\circ\\text\{C\}\$/g, '$1°C');
    return escape(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }

  // Support the headings, paragraphs, bullet lists and emphasis used by our guides.
  // HTML and other Markdown constructs remain plain text, never executable markup.
  function markdown(text) {
    return text.trim().split(/\r?\n\s*\r?\n/).map(block => {
      const lines = block.split(/\r?\n/);
      const renderLine = line => {
        if (/^### /.test(line)) return `<h4>${inline(line.slice(4).replace(/^\d+\.\s+/, ''))}</h4>`;
        if (/^\*\*[^*]+\*\*$/.test(line)) return `<h5>${inline(line.slice(2, -2))}</h5>`;
        return `<p>${inline(line)}</p>`;
      };
      let html = '', inList = false;
      for (const line of lines) {
        if (/^\* /.test(line)) {
          if (!inList) html += '<ul>';
          inList = true;
          html += `<li>${inline(line.slice(2))}</li>`;
        } else {
          if (inList) html += '</ul>';
          inList = false;
          html += renderLine(line);
        }
      }
      return html + (inList ? '</ul>' : '');
    }).join('');
  }

  function render(info) {
    const content = (key, empty) => typeof info[key] === 'string' && info[key].trim()
      ? markdown(info[key]) : `<p class="guide-empty">${empty}</p>`;
    return `<div class="plant-guides">
      <div class="guide-options" role="group" aria-label="Chọn nội dung hướng dẫn">
        <button type="button" data-guide="usage" aria-controls="guide-usage-dialog" aria-haspopup="dialog" aria-pressed="false">Hướng dẫn sử dụng</button>
        <button type="button" data-guide="cultivation" aria-controls="guide-cultivation-dialog" aria-haspopup="dialog" aria-pressed="false">Hướng dẫn canh tác</button>
      </div>
      <dialog id="guide-usage-dialog" class="guide-dialog" data-guide-dialog="usage" aria-labelledby="guide-usage-title">
        <div class="guide-header">
          <h2 id="guide-usage-title">Hướng dẫn sử dụng</h2>
          <button type="button" class="guide-close" aria-label="Đóng hướng dẫn sử dụng">Đóng ×</button>
        </div>
        <div class="guide-body" tabindex="0"><div class="guide-document">${content('usage_guide', 'Chưa có hướng dẫn sử dụng cho loài này.')}</div></div>
      </dialog>
      <dialog id="guide-cultivation-dialog" class="guide-dialog" data-guide-dialog="cultivation" aria-labelledby="guide-cultivation-title">
        <div class="guide-header">
          <h2 id="guide-cultivation-title">Hướng dẫn canh tác</h2>
          <button type="button" class="guide-close" aria-label="Đóng hướng dẫn canh tác">Đóng ×</button>
        </div>
        <div class="guide-body" tabindex="0"><div class="guide-document"><p class="guide-empty">Hướng dẫn canh tác cho loài này chưa được bổ sung.</p></div></div>
      </dialog>
    </div>`;
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-guide]');
    if (button) {
      const container = button.closest('.plant-guides');
      const dialog = container && container.querySelector(`[data-guide-dialog="${button.dataset.guide}"]`);
      if (!dialog) return;
      button.setAttribute('aria-pressed', 'true');
      document.body.classList.add('guide-modal-open');
      dialog.querySelector('.guide-body').scrollTop = 0;
      dialog.addEventListener('close', () => {
        document.body.classList.remove('guide-modal-open');
        button.setAttribute('aria-pressed', 'false');
        if (button.isConnected) button.focus();
      }, { once: true });
      dialog.showModal();
      dialog.querySelector('.guide-close').focus();
    }

    const close = event.target.closest('.guide-close');
    if (close) close.closest('dialog').close();
    if (event.target.matches('dialog.guide-dialog')) {
      const rect = event.target.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        event.target.close();
      }
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const dialog = event.target.closest('dialog.guide-dialog[open]');
    if (!dialog) return;
    const controls = [...dialog.querySelectorAll('button, a[href], summary, [tabindex="0"]')]
      .filter(control => !control.disabled && control.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });

  return { render };
})();
