/** Where the browser remembers whether the menu is collapsed. */
export const MENU_STORAGE_KEY = "persona:menu";

/** The value stored, and set on the root element, while the menu is collapsed. */
export const MENU_COLLAPSED = "collapsed";

/**
 * Marks the root element as the page is parsed, so that a collapsed menu is
 * drawn collapsed from the first paint. The `menu-collapsed:` variant in
 * globals.css styles by the mark.
 */
export const RESTORE_MENU_SCRIPT = `try{if(localStorage.getItem("${MENU_STORAGE_KEY}")==="${MENU_COLLAPSED}")document.documentElement.dataset.menu="${MENU_COLLAPSED}"}catch(e){}`;
