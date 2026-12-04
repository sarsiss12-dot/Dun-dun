import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'

export const temporaryGuest = (name, race='human', root='farmer')=>({name,race,root,look:{...DEFAULT_LOOK}})
export async function multiplayerWizard(page, mode, verified=false){
  await page.locator('.menu [data-page=multiplayer]').click()
  await page.locator('[data-mp='+mode+']').click()
  if(verified){
    await page.waitForFunction(()=>!document.querySelector('[name=account-mode] [value=verified]').disabled)
    await page.locator('[name=account-mode]').selectOption('verified')
  }
}
export async function draftGuest(page,name){
  await page.locator('[data-mp=creator]').click()
  await page.locator('.online-creator [name=name]').fill(name)
  await page.locator('.online-creator [data-rpg=create]').click()
  await page.locator('.online-creator').waitFor({state:'hidden'})
}
export async function openAbyss(host, guest){
  for(const page of [host,guest].filter(Boolean))await page.locator('.room-lobby [data-action=ready]').click()
  await host.locator('.room-lobby [data-action=start]').click()
  await host.locator('.room-lobby.shared-camp').waitFor()
  if(guest)await guest.locator('.room-lobby.shared-camp').waitFor()
}
