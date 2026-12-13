'use strict';

const saveManager = document.getElementById('saveManager');
document.getElementById('openSaves').addEventListener('click', () => {if(transitioning)return;saveManager.showModal();refreshSlots()});

const managementTabs = [...document.querySelectorAll('[role="tab"]')];

function activateManagementTab(tab) {
  for (const candidate of managementTabs) {
    const active = candidate === tab;
    candidate.setAttribute('aria-selected', String(active));
    candidate.tabIndex = active ? 0 : -1;
    document.getElementById(candidate.getAttribute('aria-controls')).hidden = !active;
  }
  if (typeof refresh === 'function' && typeof world !== 'undefined' && world) refresh();
}

for (const [index, tab] of managementTabs.entries()) {
  tab.addEventListener('click', () => activateManagementTab(tab));
  tab.addEventListener('keydown', event => {
    const last = managementTabs.length - 1;
    const nextIndex = {
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowRight: index === last ? 0 : index + 1,
      Home: 0,
      End: last
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    const next = managementTabs[nextIndex];
    activateManagementTab(next);
    next.focus();
  });
}
