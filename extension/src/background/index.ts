console.log('Siftly Gmail Assistant - Background script loaded');

chrome.runtime.onInstalled.addListener(() => {
  console.log('Siftly Gmail Assistant installed');
});

export {};