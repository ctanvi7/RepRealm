export const chapters = [
  ['The Awakening','Dawn Atoll','Sky crystal','Wake the beacon','Restore the bridge','Retrieve the sky crystal','Light the settlement'],
  ['The Lost Frontier','Canopy Reach','Verdant compass','Find the forest seal','Align the ancient machine','Recover the compass','Reconnect the outpost'],
  ['The Shattered Kingdoms','Crown Rift','Royal sigil','Contact the island crew','Repair the crossing','Collect the royal sigil','Reunite the harbours'],
  ['Ascension','Cirrus Spire','Cloud lens','Wake the sky relay','Connect the conduits','Recover the cloud lens','Illuminate the archives'],
  ['Legacy','Last Meridian','Founder’s prism','Open the city gates','Restore the aqueduct','Find the founder’s prism','Dedicate the new city']
];
export const fresh = () => ({chapter:0, step:0, phase:'ready', inventory:[], history:[]});
export function advance(state, action) {
  if(action==='pause' && state.phase==='playing') return {...state,phase:'paused'};
  if(action==='resume' && state.phase==='paused') return {...state,phase:'playing'};
  if(action==='start' && state.phase==='ready') return {...state,phase:'playing'};
  if(action==='stop' && ['playing','paused'].includes(state.phase)) return {...state,phase:'ready'};
  if(action==='next' && state.phase==='complete' && state.chapter<4) return {...state,chapter:state.chapter+1,step:0,phase:'ready'};
  if(action!=='interact' || state.phase!=='playing') return state;
  const step=state.step+1;
  if(step<4) return {...state,step};
  return {...state,step,phase:'complete',inventory:[...new Set([...state.inventory,chapters[state.chapter][2]])],history:[...state.history,state.chapter]};
}
export const objective = s => chapters[s.chapter][3+s.step] || 'Settlement restored';
