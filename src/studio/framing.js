// Fixed prints use the same camera projection for the preview and PNG.
// Keep the one-shot render within the studio's 2.2 megapixel budget.
export const prints = {
  '1:1': [1440,1440],
  '3:4': [1200,1600],
  '16:9': [1920,1080]
};
export const formats = ['native',...Object.keys(prints)];
export function printSize(format) {
  return typeof format==='string' && Object.hasOwn(prints,format) ? prints[format] : null;
}
