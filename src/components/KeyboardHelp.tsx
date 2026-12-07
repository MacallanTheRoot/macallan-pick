import { useTranslation } from 'react-i18next'

export function blocksShortcut(event: KeyboardEvent) {
  const target = event.target
  return event.defaultPrevented || event.isComposing ||
    (target instanceof Element && !!target.closest(
      'input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=textbox], dialog[open]',
    ))
}

export function KeyboardHelp({ dialogRef }: { dialogRef: React.Ref<HTMLDialogElement> }) {
  const { t } = useTranslation()
  const bindings = [
    ['← ↑ ↓ →', 'arrows'],
    ['Enter / Space', 'select'],
    ['Enter', 'confirm'],
    ['Esc', 'cancel'],
    ['Ctrl / ⌘ + Z', 'undo'],
    ['F', 'fullscreen'],
    ['?', 'help'],
  ]
  return (
    <dialog ref={dialogRef} className="keyboard-help" aria-label={t('preferences.shortcuts')}>
      <h2>{t('preferences.shortcuts')}</h2>
      <dl>
        {bindings.map(([keys, action]) => <div key={action}>
          <dt><kbd>{keys}</kbd></dt>
          <dd>{t('keyboard.' + action)}</dd>
        </div>)}
      </dl>
      <form method="dialog"><button>{t('cs.done')}</button></form>
    </dialog>
  )
}
