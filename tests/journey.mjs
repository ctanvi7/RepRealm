import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const dir='artifacts';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 const click=name=>page.getByRole('button',{name,exact:true}).click();
 await page.goto('http://127.0.0.1:5173');
 await page.locator('canvas').first().waitFor();
 await page.screenshot({path:dir+'/landing.png'});
 await click('Create your explorer');await page.getByLabel('Explorer name').fill('Skylark');
 await page.getByRole('checkbox').check();await click('Enter the realm');await click('Enter campaign');await click('Begin mission');
 await click('Wake the beacon · Space');await click('Pause');await page.reload();
 await click('Continue your journey');await click('Resume');await click('Restore the bridge · Space');
 await page.screenshot({path:dir+'/bridge.png'});await click('Retrieve the sky crystal · Space');await click('Light the settlement');
 await click('Inventory');await page.getByText('◇ Sky crystal').waitFor();await click('Map');
 const before=await page.evaluate(()=>localStorage.getItem('reprealm.world.v1'));
 await page.getByRole('button',{name:'Judge preview'}).last().click();await click('Begin mission');await click('Open the city gates · Space');await click('Leave preview');
 assert.equal(await page.evaluate(()=>localStorage.getItem('reprealm.world.v1')),before);
 await page.setViewportSize({width:390,height:844});await click('Research');await page.getByLabel('Find an activity').fill('march');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:dir+'/mobile-research.png',fullPage:true});
 assert.deepEqual(errors,[]);await writeFile(dir+'/result.txt','Passed desktop campaign, reload, preview isolation and mobile research width checks. No camera, microphone or live provider exercised.\n');
} finally {await browser.close()}
