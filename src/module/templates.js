/** Preload the templates rendered through `renderTemplate` rather than by an Application. */
export const preloadHandlebarsTemplates = async function() {

  const templatePaths = [
    "systems/mgt2/templates/roll-prompt.html",
    "systems/mgt2/templates/chat/roll.html",
    "systems/mgt2/templates/chat/collision.html",
    "systems/mgt2/templates/chat/request.html",
    "systems/mgt2/templates/chat/credit-split.html",
    "systems/mgt2/templates/chat/loot.html",
    "systems/mgt2/templates/chat/loot-open.html",
    "systems/mgt2/templates/loot-face.html",
    "systems/mgt2/templates/chat/purchase.html",
    "systems/mgt2/templates/purchase.html",
    "systems/mgt2/templates/chat/trade-lot.html",
    "systems/mgt2/templates/chat/traffic-booking.html",
    "systems/mgt2/templates/chat/traffic-delivery.html",
    "systems/mgt2/templates/chat/parts/hold.html",
    "systems/mgt2/templates/chat/damage.html",
    "systems/mgt2/templates/chat/damage-rows.html",
    "systems/mgt2/templates/actors/actor-config-sheet.html",
    "systems/mgt2/templates/actors/actor-config-characteristic-sheet.html",
    "systems/mgt2/templates/actors/actor-damage-sheet.html",
    "systems/mgt2/templates/combat/side.html"
  ];

  return foundry.applications.handlebars.loadTemplates(templatePaths);
};
