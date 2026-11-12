import { html } from 'htm/preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { TabView } from '../../components/TabView.js';
import { logStore } from '../../stores/log.js';

export function LogPage() {
  const entries = logStore.entries.value;
  const logBox = useRef(null);
  // Starts true so opening the page lands on the newest line.
  const followNewLines = useRef(true);

  useLayoutEffect(() => {
    if (followNewLines.current) logBox.current.scrollTop = logBox.current.scrollHeight;
  }, [entries]);

  // 4 px tolerance for fractional scroll positions.
  const onScroll = () => {
    const box = logBox.current;
    followNewLines.current = box.scrollHeight - box.scrollTop - box.clientHeight < 4;
  };

  return html`
    <${TabView}>
      <div class="log-panel">
        <h2>Log <span class="clear-btn" onClick=${() => logStore.clear()}>Clear</span></h2>
        <div class="log-box" ref=${logBox} onScroll=${onScroll}>
          ${entries.map((entry) => html`
            <div class="log-line ${entry.level}-line">
              <span class="ts">[${entry.timestamp}]</span>${' ' + entry.message}
            </div>
          `)}
        </div>
      </div>
    <//>
  `;
}
