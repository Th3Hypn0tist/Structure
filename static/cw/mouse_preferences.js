// Local UI preferences. Never a canonical CW mutation.
const KEY='structure.cw2d.mouse.v1';
export const DEFAULT_MOUSE_PREFERENCES=Object.freeze({
  panSensitivity:0.65,nodeDragSensitivity:1,wheelZoomSpeed:0.12,
});
const limits={panSensitivity:[0.1,2],nodeDragSensitivity:[0.1,2],
  wheelZoomSpeed:[0.01,0.5]};
export function validateMousePreferences(settings){
  const result={};
  for(const [key,[min,max]] of Object.entries(limits)){
    const value=settings?.[key];
    if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)
      throw Error(key+' must be between '+min+' and '+max);
    result[key]=value;
  }
  return result;
}
export function loadMousePreferences(storage=globalThis.localStorage){
  try{
    const raw=JSON.parse(storage.getItem(KEY)||'null');
    return validateMousePreferences({...DEFAULT_MOUSE_PREFERENCES,...(raw??{})});
  }catch{return {...DEFAULT_MOUSE_PREFERENCES};}
}
export function saveMousePreferences(settings,storage=globalThis.localStorage){
  const accepted=validateMousePreferences(settings);
  storage.setItem(KEY,JSON.stringify(accepted));
  return accepted;
}
