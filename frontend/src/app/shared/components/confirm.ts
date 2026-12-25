/* A question before something that cannot be undone. A native dialog made for the moment: it keeps the focus and closes with Escape. */
export const ask = ({ title, text, yes, no }: { title: string; text: string; yes: string; no: string }) => new Promise<boolean>((resolve) => {
  const add = <K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, className: string, words = '') => {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = words;
    return parent.appendChild(element);
  };
  const dialog = add(document.body, 'dialog', 'sheet ask');
  const heading = add(dialog, 'h2', '', title);
  heading.id = 'ask-title';
  dialog.setAttribute('aria-labelledby', heading.id);
  add(dialog, 'p', '', text);
  const buttons = add(dialog, 'div', 'chips');
  const agree = add(buttons, 'button', 'btn btn-main', yes);
  const refuse = add(buttons, 'button', 'btn btn-line', no);
  agree.onclick = () => dialog.close('yes');
  refuse.onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.remove();
    resolve(dialog.returnValue === 'yes');
  };
  dialog.showModal();
  refuse.focus();
});
