import { app, dialog, BrowserWindow, ipcMain, safeStorage, screen } from 'electron'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { fitWindowToWorkArea, getWindowMinimum } from './windowBounds'
import { journal } from './journal'

const smoke = process.argv.includes('--community-smoke')
app.setName('Cuebrim Community')
app.setPath('userData', join(app.getPath('appData'), smoke ? 'cuebrim-community-smoke' : 'cuebrim-community'))
if (!app.requestSingleInstanceLock()) app.quit()
else app.whenReady().then(async () => {
  const area = screen.getPrimaryDisplay().workArea
  const width = 1080, height = 760
  const position = fitWindowToWorkArea({
    x: area.x + Math.floor((area.width - width) / 2),
    y: area.y + Math.floor((area.height - height) / 2), width, height
  }, area)
  const win = new BrowserWindow({
    ...position, ...getWindowMinimum(area), show: false, backgroundColor: '#f6f6f0',
    webPreferences: { sandbox: true, nodeIntegration: false, contextIsolation: true,
      preload: join(__dirname, 'preload.cjs'), devTools: false, partition: 'local-practice' }
  })
  app.on('second-instance', () => { if (!smoke) { win.restore(); win.focus() } })
  const page = pathToFileURL(join(__dirname, 'index.html')).href
  const wc = win.webContents
  wc.on('will-prevent-unload', event => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question', buttons: ['Keep editing', 'Discard changes'],
      defaultId: 0, cancelId: 0, message: 'Close without saving your notes?'
    })
    if (choice === 1) event.preventDefault()
  })
  wc.setWindowOpenHandler(() => ({ action: 'deny' }))
  wc.on('will-navigate', e => e.preventDefault())
  wc.session.setPermissionRequestHandler((_wc, _p, reply) => reply(false))
  wc.session.setPermissionCheckHandler(() => false)
  wc.session.webRequest.onBeforeRequest((info, reply) => {
    reply({ cancel: !['index.html','app.js','style.css'].some(name =>
      info.url === pathToFileURL(join(__dirname, name)).href) })
  })
  const book = journal(join(app.getPath('userData'), 'notes.enc'), safeStorage)
  function check(event: Electron.IpcMainInvokeEvent) {
    if (event.sender !== wc || event.senderFrame !== wc.mainFrame || event.senderFrame.url !== page)
      throw Error('Invalid sender')
  }
  ipcMain.handle('notes:load', event => {
    check(event)
    if (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text')
      throw Error('A secure keyring is required')
    return book.load()
  })
  ipcMain.handle('notes:save', (event, value) => {
    check(event)
    return book.save(value)
  })
  await win.loadURL(page)
  if (!smoke) { win.show(); return }
  // Exercise the packaged renderer with an isolated test profile and no real notes.
  const ok = await wc.executeJavaScript(`(async () => {
    for (let n=0;n<100 && !document.querySelector('textarea:not(:disabled)');n++)
      await new Promise(resolve => setTimeout(resolve, 50))
    if (!document.querySelector('textarea:not(:disabled)') || window.require) return false
    const reset = document.querySelector('button[aria-label="Reset practice timer"]')
    const notes = document.querySelector('#notes')
    const clock = document.querySelector('.timer time')
    if (!reset || !notes || !clock) return false
    document.querySelector('.timer button').click()
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(notes, 'Practice note')
    notes.dispatchEvent(new Event('input', { bubbles: true }))
    for (let n=0;n<60 && clock.textContent === '00:00';n++)
      await new Promise(resolve => setTimeout(resolve, 50))
    if (clock.textContent === '00:00') return false
    reset.focus()
    reset.click()
    await new Promise(resolve => setTimeout(resolve, 100))
    if (clock.textContent !== '00:00' || notes.value !== 'Practice note' ||
        document.querySelector('.timer button').textContent !== 'Start timer') return false
    document.querySelector('aside > button').click()
    const modal = document.querySelector('dialog[open]')
    if (!modal || !modal.textContent.includes('END OF TERMS AND CONDITIONS')) return false
    modal.querySelector('button').click()
    document.querySelectorAll('nav button')[1].click()
    await new Promise(resolve => setTimeout(resolve, 100))
    if (!document.querySelector('h1')?.textContent.includes('window')) return false
    await window.notebook.save({windows:'sample'})
    return (await window.notebook.load()).windows === 'sample'
  })()`)
  console.log('COMMUNITY_SMOKE_' + (ok ? 'PASS' : 'FAIL'))
  app.exit(ok ? 0 : 1)
}).catch(() => { console.error('Could not start the local notebook'); app.exit(1) })
app.on('window-all-closed', () => app.quit())
