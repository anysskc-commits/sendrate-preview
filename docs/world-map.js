/* Compact Natural Earth 110m world map with 12-country corridor network (no arrows, no labels). */
window.SENDRATE_MAP = (function () {
  "use strict";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var COUNTRIES = {"FJ":"M781 268l-1 2l-2 0l2 -1l1 -1ZM777 272l-2 1l1 -2l1 1ZM19 268l0 1l0 -1Z","TZ":"M473 230l8 6l3 4l-1 3l1 2l0 2l0 2l0 2l1 2l-1 2l-2 1l-2 1l-2 0l-3 -1l-2 -3l-1 -2l-2 0l-3 -1l-2 -4l-2 -2l0 -2l0 -3l2 -1l1 -2l-1 -2l1 -2l2 -1l5 -1Z","EH":"M382 159l0 5l-7 0l0 6l-2 0l0 5l-8 0l4 0l1 -2l1 -4l3 -3l1 -3l1 -2l2 0l2 0l2 0l0 -2Z","CA":"M168 106l-3 -2l-3 -2l0 -2l1 -2l-2 -1l0 -3l3 -3l-1 -2l0 -3l0 -2l-1 -2l-3 0l-2 1l-1 -2l-3 -1l12 -13l8 -8l3 1l3 1l2 -1l3 0l2 0l3 -1l3 -1l2 1l2 -1l1 2l4 -1l-2 1l3 0l3 -1l4 2l2 0l2 0l-2 2l3 1l4 0l2 -1l3 0l3 -1l2 -1l1 2l2 0l2 1l3 0l3 0l0 -2l2 0l2 1l-1 2l2 -2l3 -2l-2 -2l2 -3l3 -1l2 0l1 3l-2 2l3 0l-2 2l4 -2l1 2l-2 1l1 2l3 -2l2 -2l2 -2l2 0l2 1l1 2l-2 1l0 2l-5 1l-2 1l-2 0l-3 2l-4 3l-3 0l-2 1l-3 1l-3 2l-3 3l-2 1l-2 3l3 0l-1 3l3 1l3 1l2 2l2 0l2 1l2 1l2 0l-1 2l0 2l0 3l2 2l2 -1l2 -2l0 -4l3 -2l2 -2l2 -1l1 -2l-1 -2l-1 -2l3 -2l0 -2l1 -4l2 0l3 1l3 -1l3 2l3 1l-1 2l-1 3l2 0l1 2l3 -2l2 -2l2 -1l1 2l1 3l1 3l0 2l2 2l2 0l1 3l2 0l0 4l-2 1l-5 1l-3 2l-3 1l-4 -1l-3 0l-2 0l-2 2l-2 1l-4 3l-3 3l2 -1l4 -3l4 -2l3 0l2 1l-3 2l0 2l0 2l2 1l4 0l2 -3l0 2l-2 3l-4 1l-3 1l-2 2l-2 0l1 -3l4 -2l-3 1l-3 0l-1 -2l1 -3l-2 0l-2 1l-1 2l-2 1l-5 1l-3 0l-3 2l-1 2l-2 0l-2 0l-4 3l-2 0l-3 1l0 -2l2 -2l0 -2l1 -3l-2 -1l0 -2l-3 -1l-2 -2l-2 -1l-2 1l-2 -1l-2 1l-2 -1l-3 -1l0 -2l-5 1l-6 0l-7 0l-5 0l-6 0l-6 0l-5 0l-2 0l-6 0l-5 0ZM255 75l2 -1l3 0l-3 2l-2 -1ZM276 53l-1 -2l5 0l2 2l-2 0l-2 0l-2 0ZM261 76l2 -1l-1 2l-1 -1ZM258 49l-4 0l3 -2l1 2ZM262 44l-3 0l3 -1l0 1ZM260 42l-2 1l0 -2l2 0l0 1ZM265 50l-2 0l-3 -1l1 -2l-4 -1l3 -1l4 0l0 2l2 1l2 0l2 0l3 -1l3 0l2 0l1 2l-2 0l-2 1l-2 0l-4 0l-4 0ZM238 43l2 0l-5 1l3 -1ZM240 42l-3 0l2 -1l1 1ZM296 101l-3 3l2 0l1 2l3 0l-1 2l2 2l-2 2l-2 0l1 -2l-3 2l1 -2l-2 0l-2 0l-4 0l1 -2l2 -2l3 -4l3 -2l0 1ZM259 69l3 2l2 1l-2 1l-3 0l-2 0l-3 1l-3 -1l2 -1l2 -2l1 -2l2 1l1 0ZM277 54l2 -1l3 1l1 2l3 0l4 2l2 3l-4 1l3 1l3 0l1 2l3 1l-2 1l-4 3l-3 -3l-2 0l0 2l2 1l1 3l-2 2l-2 -1l-3 -2l1 2l2 2l-5 -1l-3 -1l0 -2l-2 -1l-2 -1l-6 1l1 -2l3 0l4 0l1 -2l3 -2l0 -2l-2 -1l-3 -1l2 0l-1 -2l-2 0l-2 0l-3 0l-5 0l-3 -1l-3 0l2 -2l-2 0l1 -2l2 -2l3 0l4 -1l-2 1l0 2l3 -2l4 -1l1 2l-1 2l4 -1ZM255 50l3 1l3 0l-4 2l-2 0l-3 2l-2 0l1 -2l2 -2l2 -1ZM216 47l5 -2l4 -1l2 0l3 0l-2 1l-2 1l-2 0l-3 1l-3 0l-2 0ZM157 94l2 0l-3 3l1 2l-1 -2l0 -2l1 -1ZM249 41l2 0l4 1l-3 1l-5 -1l2 0l0 -1ZM166 108l-4 -1l-1 -2l-2 -1l1 -2l2 1l2 0l0 2l2 1l0 2ZM214 50l2 0l4 0l2 2l-3 0l-5 2l-4 1l-6 2l-2 -2l2 -1l2 -1l3 -2l5 -1ZM238 47l2 0l-1 2l-6 0l-4 1l-3 0l5 -2l-7 1l-2 -1l4 -2l2 0l4 1l4 1l-1 -2l3 -1l0 2ZM235 53l0 2l-1 2l2 1l2 1l-4 1l-3 1l-2 0l-2 0l-4 0l-4 1l-3 0l-2 -2l-2 1l0 -2l4 -1l2 0l2 0l-2 0l-4 0l-2 0l4 -2l-2 0l-2 0l2 -2l2 -1l6 -1l3 1l4 0l0 2l2 0l1 -2l2 -1l1 1ZM244 53l2 -2l4 0l-2 2l0 2l-4 1l-2 -1l-2 -1l4 -1ZM236 52l2 -1l-2 2l0 -1ZM254 45l-1 2l-2 2l-3 0l0 -2l-2 1l1 -2l2 0l3 0l2 -1ZM265 38l2 0l5 -1l2 2l2 0l1 2l-2 0l-4 1l-3 1l-3 -1l2 -2l-3 0l1 -2ZM274 36l3 0l4 0l3 -1l2 0l3 0l2 -1l2 0l4 0l5 0l3 0l3 0l3 0l3 1l2 0l-4 1l-4 0l-2 1l3 0l-4 1l-3 0l-3 2l-3 0l-2 0l-4 1l2 0l-2 0l-1 2l-3 0l-4 1l3 1l-5 1l-4 0l-4 0l-2 0l-3 0l4 -1l0 -2l4 1l-3 -2l2 0l3 -1l0 -2l4 0l4 0l-3 -1l-5 0l-2 0l-1 -2ZM276 64l-3 1l1 -2l2 -1l1 2l-1 0ZM245 60l-3 1l-2 0l1 -2l2 0l2 1ZM279 104l3 1l-2 0l-1 -1ZM278 111l1 2l2 0l-2 1l-2 -1l1 -2Z","US":"M168 106l5 0l6 0l2 0l5 0l6 0l6 0l5 0l7 0l6 0l4 0l3 1l3 2l2 -1l2 1l2 -1l2 1l2 2l2 1l2 2l0 4l0 2l-2 2l-1 2l4 -1l2 0l3 -2l3 -1l2 0l1 -2l2 -1l4 -1l4 0l2 -1l2 -3l2 -2l2 0l-1 4l1 2l-2 2l-2 1l-2 0l-2 2l-1 2l2 1l-2 1l-2 0l-2 0l-2 1l3 0l-3 1l-2 0l0 2l-2 2l-1 2l-2 2l0 -2l0 -2l0 2l-1 3l0 4l-4 2l-1 2l-2 1l-4 2l-2 3l-1 2l0 3l1 2l0 4l0 2l-1 2l-2 0l-1 -3l-1 -2l1 -3l-2 -3l-3 0l-2 -2l-3 1l-3 0l-1 2l-2 1l-2 -2l-2 1l-2 -1l-3 1l-2 2l-2 1l-2 1l-1 3l0 2l-2 -1l-2 -2l-1 -3l-1 -3l-3 -1l-1 2l-2 -1l-1 -2l-1 -2l-1 -2l-4 0l-2 1l-4 0l-4 -2l-3 -1l-2 0l-2 0l-1 -3l-2 -1l-2 -1l-2 -4l0 -3l0 -2l-1 -2l1 -2l1 -3l0 -2l1 -2l2 -3l1 -2l1 -2l2 -3l0 -2l0 -2l3 1l0 2l1 -3l1 -2ZM73 178l1 2l-2 1l-1 -2l2 -1ZM72 176l0 1l-1 0l0 -1l1 0ZM71 175l0 1l-1 0l0 -1l1 0ZM69 174l0 1l-1 0l0 -1l1 0ZM66 173l0 1l-1 -1l1 0ZM109 80l-2 1l2 -1ZM127 85l-1 2l-3 1l0 -2l3 0l1 -1ZM173 59l-8 8l-12 13l2 0l1 2l3 0l3 -1l0 2l1 3l0 3l2 1l-3 3l-1 -2l1 -2l-1 -2l0 -2l-4 0l-2 -1l-1 -2l-2 -1l-2 -1l-3 1l-2 -1l-4 -1l-1 2l-3 0l-3 1l-2 1l1 -2l3 -2l2 -1l-3 1l-3 2l-4 1l-3 3l-2 1l-3 1l-5 2l-4 2l-2 0l-2 0l-2 1l-3 1l-3 1l3 -2l2 -1l3 -1l3 0l5 -3l3 -1l2 -2l2 -1l-3 1l-2 0l-3 0l0 -2l-2 -1l0 -3l2 -2l3 -1l3 -2l3 0l3 -1l3 -2l-4 1l-4 0l-2 -1l0 -2l3 -1l5 -1l4 1l-1 -2l-1 -2l1 -2l3 0l4 -1l4 -2l2 0l4 -1l2 0l3 -1l2 0l4 1l3 1l3 0l3 1l3 0l2 0l1 0ZM108 72l2 0l2 1l-2 1l-3 -1l1 -1Z","KZ":"M565 106l-1 2l-1 2l-4 0l0 5l-4 1l3 5l-1 2l-2 -2l-3 0l-4 0l-3 -1l-1 2l-4 -1l-1 2l-3 2l-1 2l-4 -1l-1 -2l-1 -3l-3 -2l-3 0l-2 1l-3 -2l-5 -3l-5 1l2 9l-3 -2l-3 0l-4 -2l-1 -2l-2 -2l2 0l2 -2l1 -2l-2 -1l-2 -1l-2 1l-2 1l-1 -2l-1 -2l-2 1l-2 -2l1 -2l0 -3l2 1l3 -4l3 0l5 2l2 1l2 -1l3 -1l3 2l3 -1l-4 -3l2 -1l-1 -3l7 -1l5 -2l5 0l1 2l2 0l3 0l0 2l2 0l3 -3l3 3l7 6l3 0l3 -1l2 2l2 1l3 0l2 2Z","UZ":"M510 125l-2 -9l5 -1l4 2l4 3l2 -1l3 0l3 2l0 3l2 2l3 0l2 -1l2 -2l2 0l-2 2l2 1l4 0l-2 2l-2 0l-1 -2l-2 1l-1 3l-2 0l2 1l0 2l0 3l-2 -1l-1 -2l-3 -1l-2 -1l-2 -1l-3 -2l-1 -2l-3 -1l-2 -2l-2 -1l-2 1l-1 2l-2 0Z","PG":"M702 235l4 1l4 2l2 2l1 2l3 1l-1 2l2 3l1 3l2 1l2 2l-2 0l-2 0l-2 -1l-2 -1l-1 -2l-1 -2l-2 -1l-2 1l-2 1l-1 2l-2 0l-2 0l1 -8l0 -8ZM727 237l1 2l-1 -2l-3 -1l0 -2l1 2l2 1ZM724 243l-2 1l-2 0l-2 -2l2 0l2 -2l0 2l2 -1l1 -3l1 2l-1 2l-1 1ZM731 241l2 2l1 2l-2 -1l-1 -3Z","ID":"M702 235l0 8l-1 8l-1 -2l-3 -1l-3 1l1 -2l2 -1l-1 -2l-1 -3l-4 -2l-5 -2l-3 -2l2 -1l2 0l-3 0l-1 -2l-2 0l-1 -2l3 0l4 0l1 5l2 1l2 -2l3 -2l2 0l3 2l2 1ZM667 250l-1 3l-2 1l1 -3l2 -1ZM687 245l0 -2l0 2ZM653 218l-2 2l2 2l0 2l2 2l-2 0l-1 2l0 2l-2 2l0 2l-1 4l-3 0l-2 -1l-4 0l-1 -2l-3 0l0 -3l-2 -3l0 -2l0 -2l1 -2l1 2l2 1l2 0l2 -2l2 1l2 0l1 -4l1 -4l3 0l2 1ZM677 235l3 1l0 2l-3 -2l-3 0l3 -1ZM672 237l-2 0l2 -1l0 1ZM674 223l2 1l0 3l-2 2l-1 -3l1 -2l0 -1ZM664 226l2 0l2 -2l-1 3l-2 0l-2 0l-3 0l-2 0l-1 2l2 3l1 -2l4 0l-2 2l0 4l2 4l-1 2l0 -3l-2 1l0 -2l-2 -1l0 -2l-1 3l0 4l-2 -1l0 -2l0 -2l-1 -2l1 -2l0 -2l1 -3l2 -3l2 1l3 0ZM657 254l-3 -2l2 -1l2 2l-1 1ZM659 249l2 0l2 -1l-1 2l-3 0l-3 0l2 -2l1 1ZM653 249l2 1l-3 0l-3 0l2 -1l2 0ZM632 244l5 1l4 0l1 2l3 0l2 2l-2 1l-2 -1l-2 0l-3 0l-2 -1l-2 -1l-2 0l-4 -1l-3 -1l2 -2l3 0l2 1ZM624 231l1 3l2 2l0 3l0 4l-3 0l-2 -2l-2 -2l-1 -2l-2 -2l-1 -2l-1 -3l-2 -2l-1 -3l-3 -3l-1 -2l-1 -2l-3 -2l0 -2l5 1l2 2l1 2l2 1l2 3l2 0l2 2l1 2l2 1l-1 2l2 1Z","AR":"M273 358l3 3l3 2l2 0l-2 2l-2 -1l-2 0l-2 -6ZM282 303l0 2l-1 3l1 2l0 2l0 2l3 2l0 2l1 2l-1 3l-3 1l-4 1l-2 0l1 3l-1 2l-2 1l-2 -1l1 3l2 0l-1 2l-1 4l-3 2l0 2l3 2l2 0l0 3l-2 1l-1 3l-1 2l1 2l2 2l-3 -1l-5 0l-1 -3l-2 0l-2 -4l2 -1l-1 -2l0 -2l0 -4l0 -2l-1 -2l-2 -4l-1 -3l0 -3l0 -2l0 -3l-1 -3l1 -3l1 -3l-1 -2l-2 -5l1 -2l-1 -3l0 -2l1 -2l2 -2l-1 -2l-1 -4l3 -1l0 -3l1 -3l3 1l1 2l1 -2l2 0l5 4l2 1l3 2l2 1l-1 5l2 0l2 1l2 -1l1 -2l1 -2l2 1l0 2l-2 1l-3 4l-2 3Z","CL":"M273 358l2 6l2 0l-3 1l-3 -1l-3 -1l-2 -1l-4 -3l2 0l3 2l3 1l0 -3l2 -1l1 0ZM253 272l2 3l0 4l2 2l1 4l2 0l0 3l-3 1l1 4l1 2l-2 2l-1 2l0 2l1 3l-1 2l2 4l1 3l-1 3l0 2l0 4l1 2l-1 3l0 3l1 3l1 3l1 2l1 2l0 5l0 2l1 2l-2 1l1 3l3 1l0 2l6 1l2 1l-2 0l-2 1l1 2l-3 0l-3 -2l-3 -1l-1 -2l-2 -3l-1 -4l0 -2l1 -2l-3 -1l1 -2l0 -4l2 1l0 -5l-2 -1l0 3l-1 -4l-1 -4l1 -2l-1 -3l-1 -2l1 -5l0 -4l0 -3l-1 -4l1 -2l-1 -3l0 -3l0 -5l0 -5l0 -6l-1 -4l-1 -3l2 -2Z","CD":"M463 239l0 3l0 2l2 2l1 3l-4 0l-1 2l0 4l-1 2l2 2l1 2l-2 -1l-3 -2l-3 -1l-2 -1l-2 -1l-2 0l-2 1l0 -3l0 -3l-1 -2l0 -2l-2 0l-2 0l-1 2l-2 0l-2 0l-1 -2l-1 -2l-6 -1l-2 0l0 -2l2 -2l2 1l2 -1l1 -2l0 -2l1 -3l3 -2l0 -2l0 -2l0 -2l1 -2l1 -3l1 -3l2 0l2 1l3 1l1 -2l3 -1l2 1l3 -1l2 0l1 2l2 0l2 0l2 2l0 3l-1 2l-1 3l0 2l-1 2l0 3l0 2l0 3Z","SO":"M489 232l-1 -2l0 -9l2 -3l2 0l2 -2l2 0l6 -8l2 -2l0 -3l0 -2l2 -2l2 -1l1 2l0 2l-1 3l-1 3l-1 3l-2 4l-2 3l-2 3l-2 2l-4 2l-1 2l-3 3l0 2l-1 0ZM504 200l0 3l1 2l-3 3l-2 0l-7 -3l-1 -2l-1 -2l2 -1l1 2l3 0l2 -1l2 -1l2 0l1 0Z","KE":"M484 240l-3 -3l-8 -6l0 -3l1 -3l1 -2l-1 -3l-1 -2l1 -2l2 -2l1 2l2 1l3 2l3 1l2 -3l3 1l-2 3l0 9l1 2l-2 2l-1 2l-1 3l-1 1Z","SD":"M453 208l-2 -1l-1 -2l0 -2l-1 -2l-1 -2l-1 -2l0 -2l1 -2l0 -2l1 -2l2 0l-1 -10l3 -1l-1 -5l9 0l8 0l8 0l1 3l0 3l1 3l2 1l-1 2l-2 1l0 2l-1 3l0 3l-1 3l-2 3l-1 2l0 2l0 3l0 -2l-1 -2l-1 -2l0 -3l-3 0l1 3l-2 3l-3 -1l-2 1l-2 1l-2 -1l-3 -1l-2 0l-1 3l1 2Z","TD":"M450 179l1 10l-2 0l-1 2l0 2l-1 2l0 2l1 2l-1 2l-2 4l-2 1l-2 0l-2 2l-3 1l-2 0l-2 -2l-2 -3l2 -1l0 -2l0 -2l-1 -3l-1 -3l0 -4l2 -2l0 -3l1 -6l-1 -2l-1 -5l2 -1l9 5l8 4Z","HT":"M249 179l0 2l0 2l-2 0l-2 0l-2 -1l2 0l2 0l0 -2l-2 -1l2 0l2 0Z","DO":"M249 183l0 -2l0 -2l2 0l2 0l1 2l2 1l-2 0l-2 0l-2 1l-1 0Z","RU":"M683 57l3 0l-3 0ZM494 113l-2 2l-2 2l3 2l0 2l2 3l-1 2l-2 -2l-2 -1l-3 -1l-2 0l-2 -1l-3 -1l-2 0l-3 -2l-2 -1l-2 -1l2 -3l2 -2l-2 0l1 -2l2 0l-1 -2l0 -2l-2 -1l-2 0l-2 -1l-3 0l-1 -2l-2 -3l-2 1l-2 0l-1 -2l2 0l0 -2l-2 0l-2 -2l0 -2l-2 -1l-3 -1l-1 -2l-1 -3l1 -2l-1 -2l3 -3l2 -2l-3 -2l1 -2l-2 -1l0 -2l-2 -3l-2 -3l2 -1l2 -1l2 -1l3 1l4 1l7 2l2 1l0 2l-4 1l-8 -1l2 2l1 3l2 0l2 1l-1 -2l5 1l0 -3l3 -2l3 1l-1 -3l-1 -2l5 1l-1 2l2 1l2 -1l3 -2l5 -2l0 2l2 0l4 -1l2 -1l3 1l-1 -2l5 0l3 0l7 3l-2 -2l-2 -1l-2 -3l2 -2l0 -2l5 0l1 3l2 2l2 3l2 1l0 2l-1 3l2 0l1 -2l0 -3l-2 -1l-1 -3l-4 -2l2 -2l2 2l2 0l-2 -1l2 -1l4 0l3 1l-2 -1l-2 -3l2 0l4 0l3 0l-2 -1l1 -2l2 0l2 -1l4 0l3 0l2 0l2 -1l3 0l0 -2l3 0l3 0l2 1l2 1l5 -1l4 1l2 1l0 2l-3 1l2 1l3 0l3 1l2 -1l5 1l2 0l6 1l-1 -2l3 1l3 0l4 1l2 1l3 2l4 1l-1 -2l4 1l2 -1l3 1l4 0l-4 -2l17 0l3 2l6 1l6 0l4 0l2 1l2 1l3 1l4 0l4 0l2 0l6 2l-2 -2l5 -1l3 0l6 1l4 1l11 9l-3 0l3 2l3 1l3 2l-4 0l-3 2l-2 2l-1 2l-4 -2l-3 2l-2 0l-3 0l1 4l4 1l2 3l0 2l1 2l-2 1l2 2l-2 1l1 2l-1 3l-2 -2l-3 -4l-6 -5l-2 -3l0 -2l2 -1l1 -3l0 -2l2 -2l-2 -3l-2 0l1 2l-2 2l-4 -2l-4 0l-1 4l3 2l-3 0l-3 0l-4 -2l-2 2l-5 -1l-6 1l-2 4l-3 6l4 0l2 2l2 0l2 -1l5 3l1 2l0 2l2 3l2 4l-1 3l0 2l-1 3l-1 3l-2 3l-3 -2l-2 2l-1 -4l-2 -2l4 0l0 -3l-1 -2l0 -3l-3 0l-4 1l-2 -2l-3 -2l-4 0l-2 -3l-3 -2l-2 -3l-2 -1l-4 0l-2 0l-2 0l0 2l1 2l-1 3l-1 2l-3 -1l-2 0l-2 -1l-2 2l-3 1l-4 0l-3 -1l-2 -2l-2 0l-3 0l-4 0l-2 -2l-2 -1l-2 0l-2 -1l-1 3l0 3l-3 -1l-2 0l-2 -1l-2 0l-4 0l-3 2l-2 1l-2 -2l-2 1l-3 -2l-2 -2l-3 1l-3 -1l-7 -5l-3 -2l-3 2l-2 0l0 -2l-3 0l-2 0l-1 -2l-4 -1l-5 2l-7 1l1 3l-2 1l3 3l-3 1l-3 -1l-3 1l-2 1l-2 -1l-5 -2l-3 0l-3 3l-2 0l-1 3l0 2l2 2l2 -1l1 2l1 2ZM531 38l2 -1l4 1l5 2l2 1l-3 1l-5 -1l-3 -1l-2 -1l-2 0l2 -1ZM547 41l5 1l-7 1l0 -2l2 0ZM608 47l4 0l6 1l-4 1l-2 0l-5 -1l1 -1ZM624 48l4 1l-3 0l-4 -1l3 0ZM616 52l2 -1l4 1l-2 0l-3 0l-1 0ZM463 38l3 0l2 0l2 0l2 0l-2 1l-3 0l-4 -1ZM442 94l-4 0l-2 0l0 -2l3 0l2 0l1 2ZM482 51l3 -2l2 -1l4 -2l5 0l2 -1l3 0l-4 2l-4 1l-4 2l-1 2l-1 2l1 2l4 1l-7 0l-4 -1l1 -2l2 -3l-2 0ZM662 95l3 2l1 3l3 2l5 4l-4 0l1 3l4 3l-2 0l0 2l-1 -2l-2 -3l-2 -2l0 -2l-2 -3l-3 -3l-2 -3l-1 -2l2 1ZM111 65l-1 2l2 -2l4 0l1 2l-3 1l-3 1l-3 2l-3 0l-1 -2l-3 0l1 -2l-2 1l-3 2l11 -9l2 2l1 2ZM116 57l-2 0l2 -1l2 0l-2 1ZM464 114l2 0l2 1l2 0l-2 1l-2 2l-1 -2l-2 -1l2 -1l-1 0Z","BS":"M236 161l3 0l-3 1l0 -1ZM239 161l1 3l0 -2l-1 -1ZM237 165l1 3l-1 -3Z","FK":"M286 357l2 -2l2 1l2 0l-2 1l-2 1l-2 -1Z","NO":"M422 40l2 -1l2 1l5 1l-3 1l-2 2l-2 1l-4 -1l-4 -3l3 -2l3 1ZM450 60l-2 1l-2 0l1 -2l-3 0l-2 0l0 2l-2 1l-2 -1l-2 0l-2 -1l-2 1l-3 1l-2 1l0 2l-2 2l-2 3l0 2l-2 0l-1 2l1 3l1 3l-2 2l-2 0l-3 2l-2 1l-3 -1l-1 -3l0 -5l6 -3l3 -2l3 -3l3 -5l3 -1l4 -3l3 -1l3 0l2 -1l3 0l3 -1l5 2l-2 0l2 2ZM439 39l-2 1l-4 0l-4 0l-3 0l-2 -1l5 -1l2 1l5 0l3 0ZM436 43l-3 1l-3 0l3 -2l3 1Z","GL":"M336 35l6 -1l4 0l2 0l5 0l11 0l8 1l-3 0l-5 1l-8 0l6 0l4 0l3 0l2 1l7 -1l4 0l-5 2l-5 1l3 0l-2 1l-1 2l-1 2l2 1l-3 0l-2 1l2 1l0 3l-3 0l2 1l-3 1l-2 0l1 2l-3 0l3 2l-3 2l-2 -2l-2 2l4 0l2 1l-4 1l-5 2l-5 1l-2 0l-2 1l-3 2l-4 1l-3 1l-3 1l-2 1l-1 3l-4 2l-1 3l-1 2l-3 1l-2 -2l-3 0l-1 -2l-1 -2l-2 -2l0 -2l0 -2l-1 -2l0 -2l3 -3l2 0l2 -3l-2 1l-2 0l-2 0l0 -2l2 -1l4 1l-2 -2l-3 0l2 -2l-1 -3l-1 -2l-2 0l-3 -2l-3 -1l-4 1l-4 0l-3 -2l5 -1l3 0l-6 0l-3 -1l7 -2l6 -1l-2 -1l2 -1l5 -1l3 0l3 -1l5 0l4 0l5 -1l3 1l2 0l3 1l-3 -1l0 -1Z","TF":"M531 349l2 1l-4 2l1 -2l1 -1Z","TL":"M667 250l2 -1l2 0l-2 2l-2 0l0 -1Z","ZA":"M434 299l2 0l2 1l3 -1l0 -9l2 2l0 2l2 1l1 -2l1 -2l2 0l3 1l2 -1l0 -2l2 -1l3 -3l3 -2l2 0l2 4l1 2l-1 2l-2 1l0 2l1 2l3 -1l-1 3l-1 2l-2 1l-1 2l-2 3l-2 2l-2 2l-3 2l-2 1l-2 0l-2 -1l-2 0l-2 1l-2 1l-2 1l-2 -1l-1 -2l-1 -3l1 -2l-1 -2l-1 -3l-1 -3ZM460 300l-2 0l-3 2l2 2l2 -1l1 -2l0 -1Z","LS":"M460 300l0 2l-2 1l-3 -1l2 -1l2 -2l1 1Z","MX":"M162 147l2 0l3 0l2 1l4 2l4 0l2 0l4 -1l1 2l1 2l1 2l2 1l1 -2l2 0l2 3l1 3l1 2l2 2l0 2l-1 2l0 3l-1 3l1 3l1 2l1 2l2 1l3 0l3 0l3 -2l1 -3l2 -2l2 0l2 0l2 0l-2 3l0 2l-1 3l-2 -1l-1 2l-2 0l-2 0l-1 2l1 2l-2 0l-2 2l0 2l-2 -3l-3 -1l-3 1l-2 0l-2 -1l-3 -1l-2 -2l-2 -1l-3 -1l-1 -2l-2 -1l-1 -2l0 -2l1 -2l-1 -3l-1 -2l-2 -2l-1 -2l-1 -3l-1 -2l-2 -1l0 -2l-1 -2l-1 -2l0 -2l-1 -2l-2 1l0 3l1 3l1 3l2 3l0 2l0 2l0 2l2 1l-1 2l-1 -3l-2 -1l0 -2l0 -2l-2 -2l-2 0l-1 -2l2 -1l0 -3l-2 -2l0 -2l0 -2l0 -2Z","UY":"M282 303l3 2l3 1l2 2l2 2l0 2l-1 2l-2 1l-3 0l-2 -1l-2 -2l0 -2l-1 -2l1 -3l0 -2Z","BR":"M292 312l0 -2l-2 -2l-2 -2l-2 -1l-3 -2l1 -3l2 -3l3 -2l0 -2l-2 -1l0 -3l-1 -2l-2 1l0 -4l-2 -1l-3 0l-1 -3l0 -2l0 -2l1 -3l-2 -2l0 -2l-4 -1l-1 -2l0 -2l-1 -2l-2 0l-3 -2l-3 -1l-2 -2l0 -2l0 -3l-3 1l-3 2l-2 0l-2 1l-2 -4l-3 1l-2 -1l0 -2l-2 -3l0 -2l2 0l-1 -2l1 -2l2 -2l2 0l2 0l1 -7l0 -3l-1 -2l2 -1l-2 -1l4 -1l2 0l2 2l2 -1l2 -1l2 -1l-2 -1l0 -2l-1 -2l2 0l2 1l2 -1l2 -1l1 -2l2 1l0 2l-1 3l1 3l2 1l2 -1l2 -1l2 1l0 -2l2 0l2 1l2 0l2 -3l1 -2l2 1l1 4l1 2l-2 3l5 1l0 2l4 -1l4 2l0 3l3 -1l4 1l3 0l3 2l3 3l2 1l2 0l1 4l0 5l-1 2l-3 3l-1 3l-2 2l-1 2l1 5l-1 4l-1 2l0 4l-2 3l0 3l-2 2l-2 0l-3 1l-2 1l-2 1l-2 2l-2 2l0 2l1 2l0 2l-2 3l-2 4l-1 2l-2 1l0 3l-1 1Z","BO":"M252 255l2 0l3 -1l4 -2l-1 2l1 3l2 2l2 0l3 2l2 1l2 2l0 2l1 2l4 1l0 2l2 2l-1 2l0 3l-3 -2l-2 0l-3 1l-1 2l0 4l-3 0l-1 2l-1 -2l-3 -1l-1 3l-2 0l-1 -4l-2 -2l1 -3l-2 -3l0 -4l-1 -2l0 -2l0 -3l0 -2l-1 -5Z","PE":"M250 239l-2 0l-2 0l-2 2l-1 2l1 2l-2 0l0 2l1 2l1 3l2 1l2 0l2 2l2 0l2 4l-1 3l1 2l-1 2l1 3l-1 3l-2 2l-2 -2l-5 -3l-4 -3l-1 -2l-1 -2l-2 -4l-3 -4l-2 -5l-2 -3l-1 -2l-2 -1l0 -3l0 -2l2 -1l0 2l2 1l2 -1l1 -3l3 -1l2 -3l1 -2l-1 -2l2 1l1 2l2 3l2 0l2 0l3 1l-1 2l1 2Z","CO":"M257 225l-2 -2l-5 1l2 2l-2 1l0 2l1 2l-1 8l-1 -2l1 -2l-2 -1l-2 -1l-3 1l-1 -3l-2 -2l-2 -1l-2 -1l-2 0l-3 -2l0 -3l2 -1l2 -2l-1 -3l0 -2l0 -3l0 -2l0 -2l2 0l1 -2l2 -3l3 -1l3 -2l2 -2l1 2l-2 1l-2 2l0 2l1 2l0 2l0 2l4 0l2 3l3 0l2 0l-1 2l0 2l0 2l0 2l2 4Z","PA":"M235 207l-1 2l-2 -1l0 -2l-2 0l-2 1l1 2l-2 1l-2 -2l-2 -1l0 -2l2 1l2 0l2 -1l2 -1l2 1l2 2Z","CR":"M224 204l-1 2l0 2l-2 -1l0 -2l-2 -1l-2 -1l0 -2l2 0l2 0l2 2l1 1Z","NI":"M222 201l-2 0l-2 -1l-2 -1l-2 -2l1 -2l2 -1l2 -2l2 0l2 -1l0 2l-1 2l0 2l0 2l-1 2l1 0Z","HN":"M224 191l-2 0l-2 1l-2 1l-2 1l-1 2l-2 -1l0 -2l-2 0l0 -2l2 -2l2 0l2 0l2 0l2 0l2 1l1 1Z","SV":"M210 192l2 1l2 1l-2 1l-2 0l-2 -1l2 -1l0 -1Z","GT":"M204 192l0 -2l2 -2l2 0l-1 -2l1 -2l2 0l2 0l-1 2l0 3l2 0l-2 2l-1 2l-2 1l-2 -1l-2 -1Z","BZ":"M212 184l1 -2l0 2l0 2l-1 2l-1 -2l1 -2Z","VE":"M270 215l-1 2l-2 1l-2 0l-2 0l-2 0l1 2l0 2l2 0l-2 2l-2 1l-2 1l-2 -4l0 -2l-1 -3l0 -2l1 -2l-2 0l-2 0l-2 -2l-4 0l-1 -2l0 -2l-2 -2l1 -3l2 -2l2 -1l-1 2l-1 3l1 2l1 -2l0 -3l2 -1l1 -2l1 2l2 1l2 1l3 0l3 1l3 -2l3 0l-2 1l3 2l1 3l2 0l-1 2l0 2l-2 0l0 2l1 2Z","GY":"M279 223l-2 0l-2 1l-2 1l-1 -3l0 -3l0 -2l-1 -2l-2 -2l0 -2l2 0l0 -2l1 -2l2 1l1 2l2 2l0 3l-1 2l1 3l2 3Z","SR":"M283 222l-2 0l-1 2l-3 -3l-1 -3l0 -2l2 -3l2 1l2 -1l2 1l-1 2l0 2l1 2l-1 2Z","FR":"M289 218l-1 2l-1 2l-2 1l-2 -1l1 -2l-1 -2l0 -2l1 -2l3 1l2 2l0 1ZM412 105l3 1l-1 2l0 2l-2 2l1 2l0 2l1 2l-1 3l-4 -1l-3 1l-2 2l-3 -1l-4 -1l0 -2l1 -5l-2 -3l-2 -1l-3 -1l0 -2l3 0l3 0l-1 -2l2 1l5 -2l0 -2l2 -1l2 2l2 1l2 1l1 0ZM417 122l2 1l-1 2l-1 -2l0 -1Z","EC":"M238 228l1 2l-1 2l-2 3l-3 1l-1 2l-2 2l-2 -1l0 -2l1 -2l-3 -1l0 -3l2 -2l0 -2l3 -2l2 1l3 1l2 1Z","PR":"M260 182l2 1l-3 0l1 -1Z","JM":"M236 182l2 0l1 2l-2 0l-2 -1l1 -1Z","CU":"M228 170l2 1l3 0l3 1l2 2l2 1l1 2l2 0l-1 2l-3 -1l-3 1l2 -2l-2 0l-1 -3l-3 0l-3 -1l-2 -1l-2 1l-2 1l1 -2l2 -1l2 -1Z","ZW":"M465 283l-2 0l-3 -1l-2 -2l-3 -4l-1 -2l-1 -2l3 0l2 -1l2 -2l3 -2l3 0l1 2l3 1l-1 3l0 3l0 3l-1 2l-3 2Z","BW":"M462 283l-3 2l-2 2l-2 2l-1 2l-2 1l-2 0l-2 -1l-1 2l-2 2l-2 0l0 -3l-1 -2l0 -8l2 0l0 -9l2 0l3 -1l2 1l2 -1l1 2l1 2l2 3l2 2l3 2Z","NA":"M441 290l0 9l-2 1l-2 0l-2 -2l-3 -1l-1 -2l0 -2l0 -2l-1 -4l0 -3l-1 -2l-1 -2l-1 -3l0 -2l-2 -2l0 -2l2 -1l3 1l9 0l6 2l4 -1l2 -1l2 1l-2 1l-2 -1l-3 1l-2 0l0 9l-2 0l-1 8Z","SN":"M364 194l0 -2l1 -3l1 -2l2 0l2 1l2 0l1 2l1 2l1 3l0 2l-2 0l-2 0l-4 0l-3 0l0 -2l2 0l2 0l2 0l-2 -1l-4 0Z","ML":"M375 197l0 -2l-1 -2l1 -2l2 -1l2 0l9 0l1 -2l-2 -11l0 -11l3 0l7 5l7 6l2 2l1 2l2 -1l0 6l-1 2l-2 2l-3 0l-2 1l-2 0l-3 1l-2 2l-3 1l0 2l-2 2l-1 2l0 2l-2 -1l-2 1l-2 -1l0 -2l-1 -2l-2 0l-2 0l-2 -1Z","MR":"M364 176l9 -1l0 -4l2 -1l0 -6l7 0l0 -4l8 6l-3 0l0 11l1 11l0 2l-8 0l-3 0l-2 0l-1 2l-1 -2l-1 -2l-2 0l-2 -1l-2 0l0 -2l0 -2l0 -2l0 -2l-1 -2l-1 -1Z","BJ":"M406 213l-2 0l-1 -2l1 -6l-2 -2l0 -2l1 -2l2 -1l3 1l0 2l0 2l-1 2l-1 2l0 2l0 4Z","NE":"M431 171l1 4l1 2l-1 7l0 3l-2 2l-1 3l1 3l0 2l-2 -3l-2 2l-3 -1l-3 1l-3 -1l-2 1l-3 -2l-3 0l-1 2l0 3l-2 -1l-4 -2l-1 -3l0 -2l2 -1l3 0l2 -1l1 -3l0 -6l3 -1l6 -5l7 -4l3 1l2 1l1 -1Z","NG":"M406 213l0 -4l0 -2l0 -2l2 -2l0 -2l0 -2l0 -2l1 -3l3 0l2 1l2 1l3 0l3 -1l3 0l3 -1l2 3l1 2l-2 2l-1 2l0 2l-2 2l0 2l-1 2l-3 0l-2 1l-1 2l-1 2l-2 1l-2 1l-3 -2l0 -2l-2 -1l-3 0Z","CM":"M431 196l1 2l0 3l1 2l-2 0l0 3l2 3l-1 3l-1 3l1 3l1 2l1 2l0 2l-2 -1l-4 -1l-2 1l-2 -1l-3 0l0 -2l-2 -2l-1 -2l1 -2l1 -2l2 -1l2 1l1 -2l1 -3l2 -2l0 -2l1 -2l2 -2l-1 -2l1 -1Z","TG":"M402 201l0 2l1 2l0 6l1 2l-2 0l-1 -2l1 -4l-1 -2l0 -2l-1 -2l2 0Z","GH":"M400 201l1 2l0 2l0 2l0 3l1 2l-3 3l-3 1l-2 0l-1 -3l1 -3l1 -2l-1 -4l0 -2l3 -1l2 0l1 0Z","CI":"M383 203l2 0l2 -1l2 1l2 1l2 -1l2 5l-1 2l-1 3l1 2l-3 0l-3 1l-2 0l-2 1l0 -2l-1 -2l-1 -2l0 -2l0 -2l1 -2l-1 -2l1 0Z","GN":"M371 197l2 0l2 0l2 1l2 0l2 0l1 2l0 2l0 2l1 3l-1 2l-2 1l0 -2l-2 -1l-1 -2l-1 -2l-2 1l-2 2l-1 -2l-2 -1l-1 -2l1 -2l2 0l0 -2Z","GW":"M364 197l2 0l5 0l0 2l-2 0l-1 2l-2 -2l-2 -2Z","LR":"M382 209l0 2l0 2l2 1l-1 3l-2 -1l-2 -2l-2 -1l-1 -2l1 -3l2 -1l1 2l2 0Z","SL":"M372 206l1 -2l2 -1l2 1l0 2l0 2l-1 2l-3 0l-1 -2l0 -2Z","BF":"M388 202l1 -2l2 -3l0 -2l2 0l2 -2l3 -2l3 0l0 2l1 2l3 2l-1 2l-2 2l-2 0l-2 0l-4 0l0 3l-2 0l-2 0l-2 -2Z","CF":"M459 215l-2 0l-2 0l-2 1l-3 1l-2 1l-2 0l-3 -2l-2 0l-1 2l-2 1l-3 1l-1 2l-1 -2l-1 -2l-1 -2l0 -3l2 -3l2 -1l3 -1l2 -1l3 -1l2 -1l1 -3l3 -2l1 3l0 2l1 2l2 1l2 3l2 2l2 2Z","CG":"M440 219l-1 2l-1 3l0 2l0 2l0 2l-2 1l-2 4l0 2l-1 2l-2 1l-2 -1l-2 0l-1 2l-2 -3l1 -3l2 -1l3 0l1 -3l0 -2l0 -4l-3 0l0 -3l3 1l3 1l0 -2l1 -2l2 -1l3 0Z","GA":"M424 222l2 1l2 -1l0 2l2 1l0 3l1 3l0 2l-3 1l-3 0l0 3l-3 -2l-2 -2l-1 -2l0 -2l1 -2l1 -2l3 0l0 -3Z","GQ":"M421 222l3 0l0 3l-3 0l0 -3Z","ZM":"M466 249l3 1l2 2l0 2l0 3l0 2l-2 3l2 1l-7 2l0 2l-3 1l-3 3l-1 2l-4 -1l-2 -1l-2 1l-1 -2l-2 -2l1 -8l4 0l0 -2l0 -2l2 0l2 1l2 1l3 1l2 2l1 -3l-2 0l0 -3l0 -3l0 -3l4 0l1 0Z","MW":"M470 251l2 0l1 2l1 4l-1 2l0 3l2 1l1 5l-2 2l-1 -2l0 -2l0 -2l-2 -1l-2 -1l1 -2l1 -3l0 -2l0 -3l-1 -1Z","MZ":"M474 257l4 0l2 0l2 -1l2 -1l2 -1l0 3l0 2l0 4l1 2l-2 3l-1 2l-2 1l-3 1l-2 2l-3 3l-1 2l1 2l0 2l0 2l0 2l-1 2l-2 1l-2 1l-1 2l0 2l-2 0l0 -2l0 -2l1 -2l-1 -2l-1 -4l3 -2l0 -2l1 -2l0 -3l1 -4l-2 -1l-2 -2l-2 1l0 -3l7 -2l2 1l0 2l0 2l1 2l1 -2l1 -4l-2 -2l-1 -3l1 -2Z","SZ":"M466 295l-2 0l0 -2l2 -1l0 3Z","AO":"M428 240l-1 2l-1 -3l2 1ZM426 243l2 0l7 0l1 3l1 2l2 0l2 0l1 -2l2 -1l2 1l0 2l1 2l0 2l0 4l2 -1l2 0l0 2l0 2l-4 1l-1 8l2 2l1 2l-4 1l-5 -1l-10 -1l-2 -1l-2 1l-1 -2l0 -2l1 -2l1 -3l1 -3l1 -3l0 -2l-1 -2l0 -2l0 -3l-1 -2l-1 -2Z","BI":"M465 234l1 2l-1 2l-2 1l0 -3l1 -2l1 0Z","IL":"M473 147l-2 2l1 2l0 4l-2 -5l1 -2l0 -2l2 -1l0 2Z","LB":"M473 145l-2 1l1 -2l1 -2l0 2l0 1Z","MG":"M505 259l1 3l1 3l0 2l-2 0l1 2l-1 2l-1 2l-1 3l-1 3l-2 5l-1 3l-1 3l-2 1l-2 1l-2 -2l-1 -3l0 -2l0 -2l0 -2l2 -3l1 -2l-1 -2l0 -3l1 -3l2 0l2 -1l3 -3l1 -2l2 -1l0 -2l1 0Z","PS":"M472 150l0 -3l1 2l-1 1Z","GM":"M364 194l3 0l2 0l2 1l-2 0l-2 0l-3 0l0 -1Z","TN":"M419 153l-1 -5l-3 -3l0 -2l2 -3l-1 -3l3 -2l1 2l2 -1l-1 3l1 2l-1 2l2 2l0 2l-1 2l-2 1l0 2l-1 1Z","DZ":"M382 160l0 -4l3 -2l3 0l2 -2l2 -1l1 -2l2 -1l2 0l0 -2l-1 -2l0 -2l0 -2l2 -1l2 0l3 -2l3 -1l4 0l3 0l2 0l2 0l0 4l-1 2l-1 3l2 2l2 6l1 2l0 3l0 3l-1 2l2 2l0 2l3 1l1 2l-7 4l-6 5l-3 1l-2 1l0 -2l-3 -1l-7 -7l-7 -5l-8 -6Z","JO":"M472 147l3 1l4 -3l1 3l-4 2l2 2l-3 2l-3 1l0 -4l1 -2l-1 -2Z","AE":"M508 168l2 0l3 0l1 -2l2 -3l1 3l-1 2l0 2l0 2l-7 -1l-1 -3Z","QA":"M506 166l0 -3l1 2l0 2l-1 -1Z","KW":"M498 153l1 2l1 2l-2 0l-2 -1l1 -3l1 0Z","IQ":"M480 148l-1 -3l4 -3l0 -3l1 -2l1 -2l3 0l2 0l1 3l2 1l0 2l-1 2l2 3l2 1l2 2l0 2l2 3l-2 -1l-2 3l-4 -1l-6 -5l-4 -1l-2 -1Z","OM":"M516 172l0 -2l1 -2l-1 -2l3 2l2 1l2 0l1 2l1 2l-1 2l-1 2l-2 2l1 2l-3 1l0 2l-2 0l-1 2l-3 1l-1 -2l-2 -4l6 -3l1 -5l-1 -1ZM517 164l0 -2l0 2Z","VU":"M754 268l1 1l-1 -1ZM754 267l0 -3l1 3l-1 0Z","KH":"M618 198l0 -3l1 -2l2 -1l2 1l2 1l1 -2l2 1l1 4l-4 2l2 2l-3 0l-3 1l-1 -2l-2 -2Z","TH":"M623 193l-2 -1l-2 1l-1 2l0 3l-2 -1l-1 -2l-2 0l0 3l-1 3l0 2l0 2l2 2l1 3l2 1l2 2l-2 1l-2 -2l-2 -1l-1 -3l-2 1l0 -2l0 -4l1 -2l1 -2l-1 -3l0 -2l-2 -2l0 -2l1 -2l-2 -2l-1 -2l-1 -2l1 -3l2 -1l2 -1l1 3l1 2l1 3l2 -2l2 0l3 2l1 2l2 2l0 2l-1 2Z","LA":"M628 193l-2 -1l-1 2l-2 -1l1 -2l0 -2l-2 -2l-1 -2l-2 -2l-3 1l-2 1l-1 -3l0 -2l-1 -2l-1 -2l2 -1l0 -2l3 1l1 2l2 0l2 3l-2 0l3 3l2 3l2 2l1 2l1 4Z","MM":"M611 177l-2 1l-2 1l-1 3l1 2l1 2l2 2l-1 2l0 2l2 2l0 2l1 3l-1 2l-1 2l1 -3l-1 -2l0 -3l-2 -4l-1 -3l-1 -2l-2 1l-2 2l-2 -1l0 -3l-1 -2l-2 -3l-3 -3l0 -2l0 -2l1 -2l0 -3l2 -1l0 -2l1 -2l2 -3l1 -2l2 1l2 3l0 2l-2 2l1 3l2 -1l1 3l1 2l2 1l2 0l-1 2l0 1Z","VN":"M623 202l4 -1l-2 -2l4 -2l0 -3l-1 -4l-2 -3l-2 -2l-2 -3l-3 -2l2 -1l-2 -3l-2 0l-1 -2l-2 -2l3 0l2 -1l2 0l2 0l0 2l4 1l-3 3l-1 2l0 2l2 2l2 4l2 1l2 2l2 5l0 4l-2 2l-2 1l-2 2l-2 3l-1 -2l0 -2l-1 -1Z","KP":"M656 123l-1 2l0 2l-2 1l0 2l2 2l-2 1l-2 1l-2 0l0 -2l0 -2l-2 -1l0 -2l2 -3l3 1l2 -3l2 1Z","KR":"M652 134l3 -1l3 2l2 1l1 3l0 2l-2 0l-3 1l-1 -3l-2 -2l-1 -3Z","MN":"M566 106l4 -3l3 -1l3 1l2 1l2 0l3 1l1 -2l0 -4l2 1l2 0l2 1l2 2l3 1l4 -1l2 0l2 2l2 1l4 0l4 -1l2 -2l2 1l2 0l0 2l0 3l2 0l2 1l3 -1l3 2l-4 1l-2 2l-2 1l-2 2l-2 -1l0 2l-1 2l-2 2l-3 0l-3 1l-2 2l-3 -1l-4 -2l-2 0l-2 0l-5 0l-2 0l-1 -2l-2 -2l-4 -2l-3 0l-3 -1l-1 -3l-2 -2l-3 -1l-2 -2l-1 -1Z","IN":"M601 158l0 3l-4 1l0 3l0 2l-1 2l-1 2l0 2l-3 -4l0 2l-2 -1l1 -2l1 -2l-3 0l-2 -1l0 -2l-3 -1l-1 2l2 1l-1 2l1 2l1 2l1 2l-2 1l-3 1l1 2l-4 3l-2 3l-3 3l-1 2l-2 0l-1 2l1 4l0 2l-1 2l0 4l-2 2l-1 2l0 2l-3 -2l-2 -4l-1 -2l-2 -4l0 -3l-3 -5l-2 -4l-1 -4l0 -3l-1 -2l-2 1l-2 0l-3 -3l0 -2l-3 -2l2 -2l4 0l-1 -2l-2 -3l1 -4l2 1l2 -3l1 -3l1 -2l0 -2l-1 -3l-2 -3l4 -1l2 0l2 -2l3 3l0 2l1 2l0 3l2 1l3 2l-1 3l2 1l2 2l3 1l3 0l2 2l4 0l2 0l-1 -2l1 -2l1 2l2 2l3 -1l2 0l-2 -2l2 0l2 -2l2 -2l3 0l1 2l2 1Z","BD":"M594 173l0 2l0 2l-1 -2l-1 -2l-1 -2l-2 0l0 3l-2 -1l-1 -2l-1 -2l-1 -2l1 -2l-2 -1l1 -2l2 1l1 2l2 1l2 0l1 2l-2 2l2 1l0 -2l2 4Z","BT":"M589 159l2 2l-2 0l-2 0l-3 0l1 -3l2 0l2 1Z","NP":"M582 159l1 2l-2 1l-3 0l-3 -2l-3 0l-3 -1l-2 -2l-2 -1l0 -2l2 -2l2 1l2 2l2 0l2 2l2 1l3 0l2 1Z","PK":"M557 140l-2 2l-2 0l-3 0l0 3l3 3l-1 3l-1 2l-1 3l-2 3l-2 -1l-2 3l2 3l2 3l-4 0l-2 2l-2 -2l-2 -2l-4 0l-3 0l-3 1l0 -3l3 -2l-2 -3l-2 -1l-1 -2l3 0l2 0l3 0l2 -1l0 -2l1 -2l3 -1l1 -2l2 -2l-1 -2l2 0l0 -2l0 -2l0 -2l2 0l2 -1l2 0l2 1l1 2l4 1Z","AF":"M533 135l3 1l2 -1l2 -1l1 -2l1 2l1 2l2 0l3 -1l2 0l-2 1l-2 1l-2 0l0 2l0 2l0 2l-2 0l1 2l-2 2l0 2l-3 0l-2 3l0 2l-2 1l-2 -1l-3 1l-4 -1l2 -2l-1 -2l-2 0l0 -2l-1 -2l0 -2l0 -2l0 -3l2 1l2 0l2 -2l1 -2l1 -2l2 1Z","TJ":"M536 136l0 -3l0 -2l-2 0l2 -1l0 -2l3 -2l1 2l-2 0l0 2l2 -1l2 1l4 0l1 2l2 0l1 3l-2 0l-2 0l-2 2l-1 -3l-2 -2l-1 2l-1 2l-3 0Z","KG":"M539 123l1 -2l4 1l1 -2l3 1l4 0l3 0l2 2l-3 2l-3 1l-2 1l-3 2l-4 1l-2 -1l-2 1l0 -2l2 1l2 -1l2 -2l-3 -1l-3 0l2 -2l-1 0Z","TM":"M503 124l3 -1l3 2l3 0l1 -2l2 -1l2 1l1 2l3 0l2 3l3 2l2 1l2 1l3 1l0 2l-2 -1l-1 2l0 2l-3 1l-2 1l-2 -1l0 -2l-2 0l-3 -2l-4 -2l-2 1l-2 1l-2 0l-1 -4l-2 -1l-1 -2l0 -2l2 1l2 -1l-2 -1l-1 -2l-1 3l-1 -2Z","IR":"M500 154l-2 -2l0 -3l-2 -2l-2 -1l-2 -3l1 -2l0 -2l-2 -1l-1 -3l-2 -1l-1 -4l2 -1l1 2l2 1l3 -2l2 3l3 2l2 1l3 1l3 -1l2 -1l2 -1l2 -1l3 2l4 2l2 0l0 2l0 3l0 2l0 2l1 2l0 2l2 0l1 2l-2 2l2 3l2 1l1 2l-2 3l0 3l-4 -1l-2 -1l-3 0l-1 -3l-3 0l-2 1l-2 -1l-2 -2l-3 0l-1 -3l-2 -3l-3 0l0 1Z","SY":"M473 147l0 -2l1 -2l-2 -3l1 -2l1 -2l2 0l2 1l3 -1l2 0l2 -1l-1 2l-1 2l0 3l-4 3l-4 3l-2 -1Z","AM":"M492 132l-1 -2l-2 -1l-3 -1l0 -2l2 -1l2 1l1 2l1 2l0 2Z","SE":"M420 83l2 -3l0 -2l-2 -4l1 -2l2 0l0 -2l2 -3l2 -2l0 -2l2 0l3 -1l4 0l3 1l0 4l-2 1l-1 3l-2 2l-3 1l-1 4l3 2l-1 3l-2 1l0 3l-1 3l-3 -1l0 2l-2 0l-1 -2l-2 -3l-1 -3Z","BY":"M451 89l2 1l3 1l0 2l2 2l2 0l0 2l-2 -1l1 3l-2 0l0 2l-2 0l-2 0l-2 -1l-2 0l-2 -1l-2 1l-2 -2l0 -2l2 -1l2 -1l1 -2l1 -2l2 -1Z","UA":"M459 99l2 0l2 -1l1 2l2 2l3 1l2 1l2 0l2 1l0 2l1 2l-2 0l-1 2l-3 1l-3 1l-2 0l-4 0l-2 -1l-1 2l-2 1l-2 0l2 -2l2 0l-1 -2l-2 -1l-1 -2l-2 0l-2 0l-2 1l-2 0l-2 0l-2 -1l1 -2l1 -3l0 -3l2 0l3 0l2 0l2 0l2 1l2 0l0 -2l2 0Z","PL":"M443 95l1 2l0 2l1 3l-3 3l-3 1l-2 0l-2 -2l-2 0l-2 0l-1 -2l-2 -1l-1 -2l-1 -2l0 -2l4 -2l2 0l2 0l2 1l2 0l4 0l1 1Z","AT":"M432 109l-1 3l-2 0l-3 0l-2 0l-3 -1l-2 0l3 -1l2 0l0 -2l2 -1l2 0l2 0l2 0l0 2Z","HU":"M442 108l0 2l-2 3l-2 0l-2 1l-2 0l-2 -1l0 -3l2 -1l2 0l2 -1l4 0Z","MD":"M451 108l3 0l1 2l2 1l1 2l-2 0l-1 2l-1 -2l-1 -3l-2 -1l0 -1Z","RO":"M454 115l2 0l0 2l0 2l-2 0l-3 0l-4 0l-2 0l-1 -2l-2 0l-2 -2l-1 -2l2 -2l2 -2l2 0l2 0l2 0l2 -1l2 2l1 2l0 2l0 1Z","LT":"M448 91l-1 2l-2 2l-2 0l-2 -2l-2 -1l-1 -2l2 -1l3 0l2 0l3 2Z","LV":"M449 86l1 2l-1 2l-3 0l-3 -1l-3 0l-2 1l0 -2l2 -2l2 2l1 -2l2 -1l2 1l2 0Z","EE":"M449 82l0 2l0 2l-2 0l-2 -1l-2 1l0 -2l-2 -1l2 -1l3 0l2 0l1 0Z","DE":"M426 95l0 2l1 2l1 2l-2 1l-2 1l0 2l2 2l-2 1l1 2l-2 0l-3 0l-2 0l-2 -1l-2 1l0 -2l1 -2l-2 0l-1 -2l0 -2l-1 -2l2 -1l0 -2l0 -2l2 0l1 -3l2 0l2 2l2 0l3 0l1 1Z","BG":"M444 118l3 1l3 0l3 -1l3 1l-2 3l1 2l-2 -1l-2 1l-3 1l-3 0l-1 -2l0 -2l0 -2l0 -1Z","GR":"M453 140l-3 1l-3 -1l2 0l3 0l1 0ZM445 125l2 0l3 0l2 0l-2 1l-3 1l0 2l-2 -2l0 2l1 2l2 2l-2 1l0 3l-3 -1l0 -2l-2 -2l-1 -2l1 -2l0 -2l2 0l2 -1Z","TR":"M490 135l-2 0l-2 0l-3 1l-2 0l-2 1l-3 -1l-2 1l-1 2l0 -2l-2 0l-3 1l-3 0l-4 -1l-3 0l-3 0l-1 -3l-2 -1l1 -2l1 -4l3 0l1 -2l3 1l2 -2l3 -1l3 0l4 2l3 1l2 0l2 0l2 -1l2 0l2 1l0 2l2 0l-1 2l2 3l1 2ZM451 124l2 -1l2 1l2 1l-3 1l-2 2l-1 -2l0 -2Z","AL":"M441 126l0 2l-3 0l0 -3l0 -2l2 0l0 2l1 1Z","HR":"M432 112l2 2l2 0l1 2l-3 0l-2 0l-2 1l2 2l2 1l2 2l-2 -1l-3 -1l-2 -2l0 -2l-2 1l-1 -2l2 0l2 0l0 -2l2 -1Z","CH":"M418 110l2 2l-2 1l-2 1l-2 0l-2 -1l1 -2l3 -1l2 0Z","LU":"M411 104l1 0l0 1l-1 0l0 -1Z","BE":"M412 102l-1 2l-2 0l-2 -1l-2 -1l3 -1l2 1l2 0Z","NL":"M413 96l0 3l-2 1l1 2l-2 0l-1 -2l-3 1l3 -4l2 -1l2 0Z","PT":"M382 124l2 -1l2 1l1 2l-1 2l0 3l-1 2l0 2l-2 1l0 -2l-2 -1l0 -3l1 -2l1 -2l-1 -2Z","ES":"M385 136l1 -2l0 -3l-1 -2l2 -3l0 -2l-2 0l-2 -1l-1 -2l2 -2l3 1l2 0l3 0l4 0l5 2l3 1l2 -1l0 2l-2 1l-2 1l-2 2l-1 2l1 2l-1 2l-2 1l-1 2l-3 0l-2 0l-2 2l-2 -2l-2 -1Z","IE":"M389 95l0 2l-2 2l-3 1l-3 0l2 -3l-1 -2l3 -2l2 0l2 2Z","NC":"M748 280l1 2l0 2l-2 -2l-2 -3l2 0l1 1Z","SB":"M746 254l-2 -1l2 1ZM745 252l-1 -2l1 2ZM743 253l-2 -1l2 0l0 1ZM741 248l-2 -1l2 1ZM736 245l1 1l-1 0l-1 -1l0 -1l1 1Z","NZ":"M750 328l-2 1l-2 2l-2 1l2 -3l0 -2l1 -2l2 -2l0 -2l1 -2l-1 -3l0 -2l3 2l-1 2l0 3l1 -2l0 3l2 1l2 -1l-1 2l-2 2l-2 0l-1 2ZM730 336l3 -1l2 -1l2 -2l2 -2l2 -1l0 2l2 -1l-1 2l-4 3l-2 1l-3 2l-2 2l-3 2l-2 1l-2 1l-2 -1l-2 0l3 -3l4 -2l3 -2Z","AU":"M691 330l0 3l-3 3l-2 1l-2 -1l0 -2l1 -3l0 -2l2 1l2 0l2 0ZM657 308l-2 2l-2 0l-2 2l-2 1l-3 -1l-2 1l-3 1l-2 1l-2 0l-2 0l-2 -2l2 -2l1 -3l0 -4l1 -3l-1 -2l0 -3l-1 -2l1 -2l1 -2l0 -3l1 -2l1 -3l0 2l1 -2l2 -1l3 -1l2 0l2 -1l2 -1l3 -1l2 -1l2 -3l1 -2l1 -2l1 2l0 -2l2 0l1 -2l1 -2l2 -1l2 -1l2 1l3 1l2 -3l2 -3l3 0l1 -2l2 -1l2 2l2 0l2 0l2 1l-2 2l-2 2l-1 2l2 2l2 1l2 2l3 2l2 -1l1 -2l1 -2l1 -2l0 -2l0 -3l1 -2l1 -2l2 2l0 2l0 2l1 2l2 0l0 2l0 3l1 3l0 3l2 1l1 2l1 3l0 3l2 0l0 2l1 2l2 3l0 2l-1 3l0 2l-1 2l-2 4l-2 3l-2 2l-2 1l-1 2l-3 4l-3 3l-1 2l-2 1l-2 0l-2 1l-2 1l-2 0l-1 -2l-3 3l-2 -1l-2 -1l-2 -2l0 -2l0 -2l-2 0l2 -3l-2 1l-2 1l2 -2l2 -2l0 -2l-2 2l-2 1l-1 2l-2 -1l0 -3l0 -2l-2 -1l-3 -2l-3 1l-3 1l-3 0l-2 0Z","LK":"M575 209l0 3l-3 1l-1 -2l-1 -3l1 -4l2 1l1 2l1 2Z","CN":"M631 183l-2 -1l0 -2l3 -2l2 1l-1 3l-2 1ZM557 123l0 -2l-2 -5l3 -1l1 -5l4 1l0 -3l2 -2l2 1l2 2l3 1l2 2l0 2l4 2l3 0l3 2l3 2l1 2l2 0l5 0l2 0l2 0l4 2l2 0l3 -1l3 -1l3 0l2 -1l1 -2l-1 -2l3 0l2 -2l2 -1l2 -2l3 0l-2 -3l-2 0l-3 0l-2 0l0 -3l0 -2l3 1l2 -1l0 -4l-1 -2l0 -2l2 0l2 0l4 0l2 1l2 3l2 1l3 4l4 0l3 2l2 2l3 0l4 -1l0 2l1 3l0 3l-3 -1l1 3l1 3l0 2l-2 -2l-3 3l-2 0l-1 2l-2 3l-3 0l-1 2l-2 -2l1 -2l-3 0l-1 2l-3 1l0 2l3 2l3 2l1 -2l2 1l2 0l-2 2l-2 2l0 2l2 2l2 2l2 2l2 2l0 2l0 2l2 1l0 2l0 2l-2 3l-1 3l-1 3l-2 2l-3 2l-2 1l-2 0l-3 2l-3 1l0 3l-2 -2l-2 -2l-4 0l-1 -3l-2 0l-2 0l-2 1l-2 0l-2 1l1 2l-2 0l-2 -1l-2 -1l0 -2l-2 -3l-2 1l-1 -3l2 -2l0 -2l-1 -2l-2 -2l-3 -1l-1 -2l-2 1l-3 1l-2 2l-2 0l-2 -1l-2 0l-1 2l-1 -2l-3 0l-3 0l-2 -1l-2 -2l-2 0l-2 -2l-2 -1l-4 -1l-2 -1l-1 -3l0 -2l0 -2l-3 -3l-4 -1l-1 -2l-2 -1l-1 -3l-2 -1l-1 -2l2 -2l3 -1l3 -1l3 -3Z","CN-TW":"M654 167l0 4l-1 2l-1 -2l-1 -2l0 -2l2 -2l1 2Z","IT":"M420 112l3 -1l3 1l0 2l-2 1l0 2l2 3l1 2l3 2l2 0l1 2l2 0l1 2l-3 -1l0 2l1 2l-2 2l0 -2l-2 -3l-2 -1l-3 -2l-3 -2l-1 -2l-1 -2l-3 -1l-2 1l-2 -3l0 -2l2 0l2 0l2 -1l1 -1ZM429 133l2 0l-1 2l0 2l-2 -1l-3 -2l2 -1l2 0ZM417 126l2 1l0 4l-2 0l0 -3l-1 -2l1 0Z","DK":"M418 92l-2 0l-1 -3l0 -2l2 0l2 -1l-1 2l2 1l-2 2l0 1ZM422 90l0 3l-2 -2l2 -1Z","GB":"M389 95l-2 -1l-1 -2l2 0l2 1l-1 2ZM394 96l-1 -3l-2 0l0 -2l-1 -2l0 -3l1 -2l2 0l2 0l-2 2l2 0l2 0l-1 2l-2 2l2 0l2 3l2 3l3 1l0 2l0 2l-2 1l-2 0l-4 1l-2 0l-2 0l-2 1l3 -3l2 0l-3 -1l0 -3l3 -1Z","IS":"M376 66l-1 2l2 1l-2 2l-5 1l-2 1l-2 0l-5 -1l2 -1l-3 -1l3 -1l-4 -1l2 -1l2 -1l3 2l2 -1l2 0l3 -1l3 0Z","AZ":"M491 124l2 1l2 -1l2 1l1 2l2 1l-2 0l0 2l-1 3l-2 -2l-3 1l0 -2l-2 -1l0 -2l-2 -2l2 1l2 0l-1 -2ZM492 132l-2 -1l-1 -2l2 1l1 2Z","GE":"M478 120l2 0l3 1l2 1l2 0l2 0l2 2l1 2l-2 0l-2 -1l-2 1l-2 -1l-2 0l-1 -3l-2 -1l-1 -1Z","PH":"M657 197l-1 -2l2 0l0 3l-1 -1ZM662 203l0 -2l1 2l2 -3l0 3l-2 2l-2 -1l1 -1ZM670 207l0 2l0 3l-1 -2l0 3l-3 0l-1 -2l-1 -2l-3 2l1 -3l2 -2l1 2l2 -2l1 -2l2 1l0 2ZM653 205l-3 2l3 -3l1 -2l1 -2l0 2l-2 3ZM658 183l1 3l0 2l-1 3l2 2l3 1l1 2l-2 0l-1 -2l-2 0l-3 0l1 -2l-2 -1l-1 -4l0 -3l1 -2l2 1l1 0ZM660 200l2 -1l0 2l-2 1l0 -2ZM667 198l1 3l-2 -1l1 2l-2 -1l1 -2l-1 -2l2 0l0 1Z","MY":"M614 212l2 1l2 1l2 0l1 2l1 2l0 2l1 2l1 2l-2 1l-2 -2l-3 -2l-1 -3l-1 -2l0 -3l-1 -1ZM653 218l-2 -1l-3 0l0 3l-2 5l-2 0l-2 -1l-2 2l-2 0l-2 -1l-1 -2l2 1l2 -3l3 -1l2 -2l2 0l1 -2l2 -3l1 -2l2 1l1 2l2 1l-1 2l-1 1Z","BN":"M647 215l0 2l-2 0l2 -2Z","SI":"M426 112l2 1l3 -1l-1 2l-2 1l-2 0l0 -3Z","FI":"M446 61l3 3l1 4l0 2l2 1l-1 2l3 1l-2 3l-3 3l-3 0l-3 1l-3 0l-3 -2l0 -2l-1 -2l2 -3l4 -2l0 -2l-2 -1l-1 -4l-3 -1l-3 -1l3 0l2 0l2 1l2 -1l0 -2l2 0l3 0l-1 2Z","SK":"M443 106l-1 2l-3 -1l-2 1l-3 1l-2 0l0 -2l2 0l1 -2l2 1l2 -1l2 0l2 1Z","CZ":"M428 101l2 1l1 2l2 -1l2 1l0 2l-2 1l-2 0l-2 -1l-2 2l-2 -2l-2 -2l2 -2l2 -1l1 0Z","ER":"M477 192l1 -4l0 -2l2 -1l1 -2l2 3l0 3l4 3l2 1l1 2l2 2l-2 0l-2 -2l-1 -2l-2 -1l-2 -1l-3 0l0 2l-3 -1Z","JP":"M682 131l-1 2l1 3l0 2l1 3l-2 1l-4 0l-1 3l-2 -1l-1 -2l-3 0l-2 2l-3 0l3 2l0 4l-2 0l0 -2l-2 -1l-1 -2l2 -2l2 -3l4 -1l2 1l1 -5l3 -1l1 -4l-2 -3l2 -2l3 3l1 3ZM681 119l3 1l-3 1l0 3l-4 -2l0 3l-2 0l-2 -3l0 -2l2 0l-1 -3l0 -2l3 2l2 1l2 1ZM669 145l0 -2l2 -1l2 1l0 2l-2 0l0 2l-2 -1l0 -1Z","PY":"M278 278l0 2l1 3l2 0l2 1l1 3l2 0l1 2l0 2l-1 3l-1 2l-2 1l-2 -1l-2 0l1 -4l-2 -2l-3 -2l-2 -1l-4 -4l0 -3l1 -3l3 -1l2 0l3 1l0 1Z","YE":"M510 181l2 4l0 2l-1 2l-2 1l-4 2l-2 1l-2 1l-2 1l-2 0l-1 2l-2 0l-2 -2l0 -2l-1 -2l0 -2l0 -2l1 -3l4 1l2 0l2 1l2 -3l2 -1l6 -1Z","SA":"M472 155l2 0l3 -2l-1 -3l4 -2l2 1l4 1l6 5l4 1l2 0l2 1l1 2l1 2l2 1l0 2l1 2l2 1l2 4l6 1l2 1l-1 5l-6 3l-6 1l-2 1l-2 3l-2 -1l-2 0l-3 0l-2 1l-2 -1l-2 -3l-1 -2l-1 -2l-3 -3l0 -2l-2 -4l-2 -1l-1 -2l0 -2l-2 -2l-1 -2l-1 -2l-1 -2l0 -1Z","CY":"M466 141l2 -1l2 -1l-2 1l-2 1ZM466 141l2 0l-2 1l0 -1Z","MA":"M396 140l0 2l0 2l1 2l0 2l-2 0l-2 1l-1 2l-2 1l-2 2l-3 0l-3 2l0 3l0 2l-2 0l-2 0l-2 0l0 2l-2 3l-3 3l-1 4l-1 2l-5 0l1 -2l1 -2l1 -2l1 -2l1 -3l2 -2l2 -3l3 -1l2 -2l2 -2l0 -4l1 -2l1 -3l2 -1l2 -1l1 -2l1 -2l2 0l3 1l2 0l1 0Z","EG":"M477 173l-8 0l-8 0l-9 0l0 -9l-1 -9l0 -2l0 -2l0 -2l3 0l2 1l2 1l3 -1l2 0l2 0l3 1l2 -1l2 4l-1 2l0 2l-2 0l-2 -4l0 3l2 2l2 4l1 3l2 3l0 2l3 2Z","LY":"M452 173l1 5l-3 0l-8 -3l-9 -5l-2 1l-3 0l-3 -1l-1 -2l-2 -1l-1 -2l-2 -2l1 -2l0 -2l0 -3l-1 -3l2 -2l1 -2l1 -2l3 -1l2 1l3 1l1 2l2 0l3 1l2 2l2 -2l-1 -2l2 -2l2 -1l3 1l2 1l2 1l0 2l0 2l0 2l1 9l0 9Z","ET":"M502 208l-6 8l-2 0l-2 2l-2 0l-2 0l-3 1l-2 0l-4 -2l-2 0l0 -2l-3 -3l-1 -2l-3 -1l1 -2l2 0l0 -3l0 -2l1 -2l1 -2l2 -4l0 -2l3 1l0 -2l2 1l2 0l3 1l1 2l2 2l-1 2l0 2l2 -1l0 2l1 2l8 4l2 0Z","DJ":"M490 197l2 0l-1 2l0 2l-2 0l0 -2l1 -2Z","UG":"M473 230l-5 1l-2 0l-2 1l-1 -2l1 -3l1 -2l1 -2l0 -4l2 0l2 0l2 0l2 0l1 4l-1 2l-1 2l0 3Z","RW":"M465 231l1 3l-2 0l-2 1l1 -3l2 -1Z","BA":"M436 122l-2 -1l-1 -2l-2 -1l0 -2l2 0l3 0l1 2l1 2l-2 1l0 1Z","MK":"M444 123l1 2l-2 1l-2 0l-1 -2l2 -1l2 0Z","RS":"M436 114l2 -1l2 1l1 2l2 1l1 2l1 2l-1 2l-2 0l0 -2l-2 0l-2 0l0 -2l-1 -3l-1 -2Z","ME":"M439 122l-1 2l-2 -2l1 -2l2 1l0 1Z","XK":"M440 124l-1 -2l2 -2l1 2l-1 2l-1 0Z","TT":"M268 201l2 0l0 2l-2 0l0 -2Z","SS":"M466 219l-2 -1l-2 -1l-2 0l-1 -2l-2 -2l-2 -2l-1 -2l-3 -2l2 -3l2 -2l2 2l2 0l3 1l1 -2l3 1l2 -2l1 -3l2 -1l0 2l1 2l0 3l1 2l-2 0l-1 2l2 0l1 2l3 3l-2 2l-1 2l-3 1l-2 0l-2 0Z"};
  var CENTROIDS = {"FJ":[776,272],"TZ":[475,243],"EH":[374,168],"CA":[208,90],"US":[205,129],"KZ":[530,106],"UZ":[526,124],"PG":[708,242],"ID":[644,230],"AR":[273,324],"CL":[256,317],"CD":[450,233],"SO":[497,219],"KE":[481,228],"SD":[462,188],"TD":[440,190],"HT":[248,180],"DO":[251,181],"RU":[479,85],"BS":[240,162],"FK":[291,356],"NO":[415,80],"GL":[340,50],"TF":[530,350],"TL":[669,250],"ZA":[447,304],"LS":[458,301],"MX":[186,169],"UY":[286,310],"BR":[290,263],"BO":[263,269],"PE":[240,251],"CO":[241,217],"PA":[228,206],"CR":[221,203],"NI":[219,197],"HN":[216,191],"SV":[211,194],"GT":[208,191],"BZ":[212,185],"VE":[262,210],"GY":[274,215],"SR":[280,218],"FR":[404,113],"EC":[232,231],"PR":[260,183],"JM":[237,183],"CU":[236,175],"ZW":[463,275],"BW":[451,283],"NA":[436,279],"SN":[369,190],"ML":[396,182],"MR":[379,179],"BJ":[405,202],"NE":[420,185],"NG":[419,206],"CM":[427,217],"TG":[402,206],"GH":[398,208],"CI":[388,209],"GN":[379,202],"GW":[369,198],"LR":[380,212],"SL":[375,207],"BF":[397,197],"CF":[445,211],"CG":[434,228],"GA":[425,229],"GQ":[419,222],"ZM":[456,264],"MW":[471,261],"MZ":[480,263],"SZ":[465,294],"AO":[438,258],"BI":[464,236],"IL":[471,151],"LB":[473,143],"MG":[499,274],"PS":[472,148],"GM":[368,194],"TN":[418,144],"DZ":[406,160],"JO":[474,151],"AE":[513,167],"QA":[506,165],"KW":[498,155],"IQ":[488,146],"OM":[517,175],"VU":[754,266],"KH":[622,197],"TH":[614,189],"LA":[616,180],"MM":[601,174],"VN":[630,193],"KP":[650,129],"KR":[657,139],"MN":[600,114],"IN":[566,177],"BD":[589,169],"BT":[586,160],"NP":[574,157],"PK":[542,152],"AF":[535,143],"TJ":[545,133],"KG":[546,124],"TM":[516,129],"IR":[512,148],"SY":[477,141],"AM":[488,127],"SE":[433,80],"BY":[452,95],"UA":[461,105],"PL":[436,99],"AT":[428,110],"HU":[437,111],"MD":[454,110],"RO":[448,114],"LT":[444,92],"LV":[446,87],"EE":[446,84],"DE":[420,101],"BG":[449,122],"GR":[443,130],"TR":[470,131],"AL":[440,127],"HR":[432,114],"CH":[416,112],"LU":[411,105],"BE":[408,103],"NL":[410,99],"PT":[384,130],"ES":[393,127],"IE":[385,96],"NC":[747,280],"SB":[740,248],"NZ":[739,331],"AU":[678,291],"LK":[573,209],"CN":[610,139],"CN-TW":[652,169],"IT":[425,124],"DK":[417,89],"GB":[397,97],"IS":[369,70],"AZ":[493,127],"GE":[486,124],"PH":[659,196],"MY":[619,218],"BN":[645,217],"SI":[429,114],"FI":[447,73],"SK":[436,107],"CZ":[429,104],"ER":[481,189],"JP":[678,138],"PY":[274,282],"YE":[497,190],"SA":[494,169],"CY":[468,140],"MA":[386,149],"EG":[464,161],"LY":[437,162],"ET":[484,208],"DJ":[491,198],"UG":[471,223],"RW":[465,233],"BA":[435,118],"MK":[442,125],"RS":[440,118],"ME":[437,122],"XK":[441,122],"TT":[270,201],"SS":[465,210],"BH":[505,163],"HK":[639,173],"SG":[623,225]};
  var HUBS = ["US","CA","MX","GB","DE","AE","IN","NP","SG","PH","AU","JP"];
  var NET = [["US","GB"],["US","MX"],["US","IN"],["US","NP"],["CA","GB"],["GB","DE"],["GB","IN"],["DE","AE"],["AE","NP"],["IN","SG"],["SG","PH"],["AU","JP"]];
  var SMALL = { NP:1, SG:1, HK:1, QA:1, BH:1, KW:1, AE:1, LK:1, IE:1, NL:1, BE:1, CH:1, AT:1, DK:1, PT:1, BD:1 };

  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(SVG_NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, String(attrs[k])); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function curveD(p1, p2) {
    var dist = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    var lift = Math.min(110, Math.max(26, dist * 0.25));
    var mx = Math.round((p1[0] + p2[0]) / 2);
    var my = Math.max(16, Math.round((p1[1] + p2[1]) / 2 - lift));
    return "M" + p1[0] + " " + p1[1] + "Q" + mx + " " + my + " " + p2[0] + " " + p2[1];
  }

  function init(container) {
    if (!container || container._srMapReady) return;
    container.textContent = "";
    var svg = svgEl("svg", {
      "class": "ne-world-map",
      viewBox: "0 0 800 400",
      preserveAspectRatio: "xMidYMid meet",
      role: "img",
      "aria-label": "Global remittance corridor network map"
    }, container);

    var defs = svgEl("defs", null, svg);
    var grad = svgEl("linearGradient", { id: "neRouteGrad", x1: "0%", y1: "0%", x2: "100%", y2: "0%" }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#0d7c75" }, grad);
    svgEl("stop", { offset: "50%", "stop-color": "#06b6d4" }, grad);
    svgEl("stop", { offset: "100%", "stop-color": "#f59e0b" }, grad);

    var gLand = svgEl("g", { "class": "ne-countries" }, svg);
    var pathMap = {};
    Object.keys(COUNTRIES).forEach(function (iso) {
      pathMap[iso] = svgEl("path", { d: COUNTRIES[iso], "data-iso": iso, "class": "ne-country" }, gLand);
    });

    var gNet = svgEl("g", { "class": "ne-network", "aria-hidden": "true" }, svg);
    var gOverlay = svgEl("g", { "class": "ne-overlay" }, svg);

    container._srMapReady = true;
    container._srSvg = svg;
    container._srPaths = pathMap;
    container._srNet = gNet;
    container._srOverlay = gOverlay;
  }

  var DEST_HUBS = ["IN", "NP", "PH", "PK", "BD", "MX", "BR", "CO", "NG", "KE", "MA", "TR", "VN", "ID", "GB", "US", "CA", "AU", "DE", "SG", "JP", "KR"];

  function render(container, fromIso, toIso, fromLabel, toLabel) {
    if (!container) return;
    init(container);
    var paths = container._srPaths;
    var net = container._srNet;
    var overlay = container._srOverlay;
    var svg = container._srSvg;

    Object.keys(paths).forEach(function (k) { paths[k].setAttribute("class", "ne-country"); });
    if (fromIso && paths[fromIso]) {
      paths[fromIso].setAttribute("class", "ne-country ne-country-send");
      paths[fromIso].parentNode.appendChild(paths[fromIso]);
    }
    if (toIso && paths[toIso]) {
      paths[toIso].setAttribute("class", "ne-country ne-country-recv");
      paths[toIso].parentNode.appendChild(paths[toIso]);
    }

    net.textContent = "";
    overlay.textContent = "";
    if (fromLabel && toLabel) {
      svg.setAttribute("aria-label", "Global transfer network radiating from " + fromLabel + " to " + toLabel);
    }

    var p1 = CENTROIDS[fromIso], p2 = CENTROIDS[toIso];
    if (p1) {
      var spokes = [];
      for (var i = 0; i < DEST_HUBS.length && spokes.length < 16; i++) {
        var dst = DEST_HUBS[i];
        if (dst !== fromIso && dst !== toIso && CENTROIDS[dst]) spokes.push(dst);
      }
      spokes.forEach(function (dst) {
        var pt = CENTROIDS[dst];
        svgEl("path", { d: curveD(p1, pt), "class": "ne-net-line", "data-spoke": fromIso + "-" + dst }, net);
        svgEl("circle", { cx: pt[0], cy: pt[1], r: 2.8, "class": "ne-hub-dot" }, net);
      });
    }

    if (p1 && p2) {
      var arcD = curveD(p1, p2);
      svgEl("path", { d: arcD, "class": "ne-route-glow" }, overlay);
      svgEl("path", { d: arcD, "class": "ne-route-arc", stroke: "url(#neRouteGrad)" }, overlay);

      if (SMALL[fromIso]) svgEl("circle", { cx: p1[0], cy: p1[1], r: 12, "class": "ne-small-halo ne-halo-send" }, overlay);
      if (SMALL[toIso]) svgEl("circle", { cx: p2[0], cy: p2[1], r: 12, "class": "ne-small-halo ne-halo-recv" }, overlay);

      var gFrom = svgEl("g", { "class": "ne-pin ne-pin-send", transform: "translate(" + p1[0] + "," + p1[1] + ")" }, overlay);
      svgEl("circle", { r: 8, "class": "ne-pin-ring" }, gFrom);
      svgEl("circle", { r: 4.2, "class": "ne-pin-core" }, gFrom);

      var gTo = svgEl("g", { "class": "ne-pin ne-pin-recv", transform: "translate(" + p2[0] + "," + p2[1] + ")" }, overlay);
      svgEl("circle", { r: 9, "class": "ne-pin-ring" }, gTo);
      svgEl("circle", { r: 4.5, "class": "ne-pin-core" }, gTo);
    }
  }


  /* ===== Glowing orthographic globe drawn from the same Natural Earth geometry ===== */
  var R = 200, CX = 260, CY = 250, VIEW = 520;
  var parsed = null;

  function parseRings(d) {
    var toks = d.match(/[MlZ]|-?\d+(?:\.\d+)?/g) || [];
    var rings = [], ring = null, x = 0, y = 0, i = 0;
    while (i < toks.length) {
      var t = toks[i];
      if (t === "M") { x = +toks[i + 1]; y = +toks[i + 2]; ring = [[x, y]]; rings.push(ring); i += 3; }
      else if (t === "l") { x += +toks[i + 1]; y += +toks[i + 2]; ring.push([x, y]); i += 3; }
      else i += 1;
    }
    return rings.filter(function (r) { return r.length > 2; });
  }

  function lonLat(p) { return [(p[0] / 800) * 360 - 180, 90 - (p[1] / 400) * 180]; }

  function toVec(lon, lat) {
    var a = lon * Math.PI / 180, b = lat * Math.PI / 180;
    return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
  }

  function geometry() {
    if (parsed) return parsed;
    parsed = {};
    Object.keys(COUNTRIES).forEach(function (iso) {
      parsed[iso] = parseRings(COUNTRIES[iso]).map(function (ring) {
        var out = [];
        for (var i = 0; i < ring.length; i++) {
          var a = lonLat(ring[i]);
          out.push(a);
          var b = lonLat(ring[(i + 1) % ring.length]);
          var steps = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 3);
          for (var k = 1; k < steps; k++) {
            out.push([a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps]);
          }
        }
        return out.map(function (ll) { return toVec(ll[0], ll[1]); });
      });
    });
    return parsed;
  }

  function centroidVec(iso) {
    var c = CENTROIDS[iso];
    if (!c) return null;
    var ll = lonLat(c);
    return toVec(ll[0], ll[1]);
  }

  function viewFor(fromIso, toIso) {
    var a = centroidVec(fromIso), b = centroidVec(toIso);
    var v;
    if (a && b) {
      v = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
      if (Math.hypot(v[0], v[1], v[2]) < 0.2) v = [-(a[1]), a[0], 0.3];
    } else v = a || b || toVec(20, 20);
    var lon = Math.atan2(v[1], v[0]) * 180 / Math.PI;
    var lat = Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI;
    lat = Math.max(-20, Math.min(28, lat * 0.5 + 8));
    return { lon: lon, lat: lat };
  }

  function projector(view) {
    var l0 = view.lon * Math.PI / 180, p0 = view.lat * Math.PI / 180;
    var sl = Math.sin(l0), cl = Math.cos(l0), sp = Math.sin(p0), cp = Math.cos(p0);
    return function (v) {
      var x = v[0] * cl + v[1] * sl;
      var y = -v[0] * sl + v[1] * cl;
      var z = v[2];
      var sx = y;
      var sy = cp * z - sp * x;
      var depth = sp * z + cp * x;
      return [CX + R * sx, CY - R * sy, depth];
    };
  }

  function fmt(n) { return Math.round(n * 10) / 10; }

  function clipRing(pts) {
    var out = [];
    var n = pts.length;
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n];
      var ain = a[2] >= 0, bin = b[2] >= 0;
      if (ain) out.push(a);
      if (ain !== bin) {
        var t = a[2] / (a[2] - b[2]);
        var ix = a[0] + (b[0] - a[0]) * t, iy = a[1] + (b[1] - a[1]) * t;
        var len = Math.hypot(ix - CX, iy - CY) || 1;
        out.push([CX + (ix - CX) / len * R, CY + (iy - CY) / len * R, 0, true]);
      }
    }
    return out;
  }

  function ringPath(pts) {
    if (pts.length < 3) return "";
    var d = "M" + fmt(pts[0][0]) + " " + fmt(pts[0][1]);
    for (var i = 1; i <= pts.length; i++) {
      var p = pts[i % pts.length], prev = pts[i - 1];
      if (p[3] && prev[3]) {
        var a1 = Math.atan2(prev[1] - CY, prev[0] - CX), a2 = Math.atan2(p[1] - CY, p[0] - CX);
        var delta = a2 - a1;
        while (delta > Math.PI) delta -= 2 * Math.PI;
        while (delta < -Math.PI) delta += 2 * Math.PI;
        d += "A" + R + " " + R + " 0 0 " + (delta > 0 ? 1 : 0) + " " + fmt(p[0]) + " " + fmt(p[1]);
      } else {
        d += "L" + fmt(p[0]) + " " + fmt(p[1]);
      }
    }
    return d + "Z";
  }

  function arcPoints(a, b, lift) {
    var dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    var om = Math.acos(dot);
    var pts = [];
    for (var i = 0; i <= 48; i++) {
      var t = i / 48, v;
      if (om < 1e-6) v = a;
      else {
        var s1 = Math.sin((1 - t) * om) / Math.sin(om), s2 = Math.sin(t * om) / Math.sin(om);
        v = [a[0] * s1 + b[0] * s2, a[1] * s1 + b[1] * s2, a[2] * s1 + b[2] * s2];
      }
      var h = 1 + lift * Math.sin(Math.PI * t);
      pts.push([v[0] * h, v[1] * h, v[2] * h]);
    }
    return pts;
  }

  function projectArc(project, a, b, lift) {
    var pts = arcPoints(a, b, lift).map(project);
    var parts = [], cur = [];
    pts.forEach(function (p) {
      if (p[2] >= -0.02) cur.push(p);
      else { if (cur.length > 1) parts.push(cur); cur = []; }
    });
    if (cur.length > 1) parts.push(cur);
    return parts.map(function (seg) {
      return "M" + seg.map(function (p) { return fmt(p[0]) + " " + fmt(p[1]); }).join("L");
    }).join("");
  }

  function graticule(project) {
    var d = "";
    var lon, lat, pts, i;
    for (lon = -180; lon < 180; lon += 30) {
      pts = [];
      for (lat = -90; lat <= 90; lat += 3) pts.push(toVec(lon, lat));
      d += lineParts(pts.map(project));
    }
    for (lat = -60; lat <= 60; lat += 30) {
      pts = [];
      for (lon = -180; lon <= 180; lon += 3) pts.push(toVec(lon, lat));
      d += lineParts(pts.map(project));
    }
    return d;
  }

  function lineParts(pts) {
    var d = "", open = false;
    pts.forEach(function (p) {
      if (p[2] >= 0) { d += (open ? "L" : "M") + fmt(p[0]) + " " + fmt(p[1]); open = true; }
      else open = false;
    });
    return d;
  }

  function initGlobe(container) {
    if (!container || container._srGlobeReady) return;
    container.textContent = "";
    var svg = svgEl("svg", {
      "class": "ne-world-map sr-globe",
      viewBox: "0 0 " + VIEW + " " + VIEW,
      preserveAspectRatio: "xMidYMid meet",
      role: "img",
      "aria-label": "Glowing globe showing international money transfer connections"
    }, container);
    var defs = svgEl("defs", null, svg);
    function radial(id, stops) {
      var g = svgEl("radialGradient", { id: id, cx: "38%", cy: "32%", r: "72%" }, defs);
      stops.forEach(function (s) { svgEl("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] }, g); });
    }
    radial("srGlobeOceanLight", [["0%", "#f4fffb", 1], ["55%", "#d9f3ea", 1], ["100%", "#a9ddd0", 1]]);
    radial("srGlobeOceanDark", [["0%", "#155e63", 1], ["55%", "#0b3a3f", 1], ["100%", "#052023", 1]]);
    var halo = svgEl("radialGradient", { id: "srGlobeHalo", cx: "50%", cy: "50%", r: "50%" }, defs);
    svgEl("stop", { offset: "72%", "stop-color": "#2dd4bf", "stop-opacity": 0 }, halo);
    svgEl("stop", { offset: "84%", "stop-color": "#2dd4bf", "stop-opacity": 0.28 }, halo);
    svgEl("stop", { offset: "100%", "stop-color": "#06b6d4", "stop-opacity": 0 }, halo);
    var glow = svgEl("filter", { id: "srGlobeGlow", x: "-40%", y: "-40%", width: "180%", height: "180%" }, defs);
    svgEl("feGaussianBlur", { stdDeviation: "3.2", result: "b" }, glow);
    var merge = svgEl("feMerge", null, glow);
    svgEl("feMergeNode", { "in": "b" }, merge);
    svgEl("feMergeNode", { "in": "SourceGraphic" }, merge);
    var clip = svgEl("clipPath", { id: "srGlobeClip" }, defs);
    svgEl("circle", { cx: CX, cy: CY, r: R }, clip);

    svgEl("circle", { cx: CX, cy: CY, r: R + 52, "class": "sr-globe-halo", fill: "url(#srGlobeHalo)" }, svg);
    svgEl("circle", { cx: CX, cy: CY, r: R, "class": "sr-globe-ocean" }, svg);
    var gSphere = svgEl("g", { "clip-path": "url(#srGlobeClip)" }, svg);
    var grat = svgEl("path", { "class": "sr-globe-grid" }, gSphere);
    var gLand = svgEl("g", { "class": "ne-countries" }, gSphere);
    var pathMap = {};
    Object.keys(COUNTRIES).forEach(function (iso) {
      pathMap[iso] = svgEl("path", { "data-iso": iso, "class": "ne-country" }, gLand);
    });
    svgEl("circle", { cx: CX, cy: CY, r: R, "class": "sr-globe-rim" }, svg);
    var gNet = svgEl("g", { "class": "ne-network", "aria-hidden": "true" }, svg);
    var gOverlay = svgEl("g", { "class": "ne-overlay" }, svg);

    container._srGlobeReady = true;
    container._srSvg = svg;
    container._srPaths = pathMap;
    container._srNet = gNet;
    container._srOverlay = gOverlay;
    container._srGrid = grat;
  }

  var GLOBE_HUBS = ["US", "CA", "MX", "BR", "GB", "DE", "AE", "IN", "NP", "SG", "PH", "AU", "JP", "KR", "NG", "KE", "ZA"];

  function renderGlobe(container, fromIso, toIso, fromLabel, toLabel) {
    if (!container) return;
    initGlobe(container);
    var paths = container._srPaths, net = container._srNet, overlay = container._srOverlay, svg = container._srSvg;
    var geo = geometry();
    var view = viewFor(fromIso, toIso);
    var project = projector(view);
    container._srGrid.setAttribute("d", graticule(project));

    Object.keys(paths).forEach(function (iso) {
      var d = geo[iso].map(function (ring) { return ringPath(clipRing(ring.map(project))); }).join("");
      var cls = "ne-country";
      if (iso === fromIso) cls += " ne-country-send";
      else if (iso === toIso) cls += " ne-country-recv";
      paths[iso].setAttribute("d", d);
      paths[iso].setAttribute("class", cls);
      paths[iso].style.display = d ? "" : "none";
    });
    if (paths[fromIso]) paths[fromIso].parentNode.appendChild(paths[fromIso]);
    if (paths[toIso] && toIso !== fromIso) paths[toIso].parentNode.appendChild(paths[toIso]);

    net.textContent = "";
    overlay.textContent = "";
    if (fromLabel && toLabel) svg.setAttribute("aria-label", "Glowing globe with transfer connections from " + fromLabel + " to " + toLabel);

    var a = centroidVec(fromIso), b = centroidVec(toIso);
    if (a) {
      var spokes = 0;
      GLOBE_HUBS.forEach(function (dst) {
        if (spokes >= 9 || dst === fromIso || dst === toIso) return;
        var v = centroidVec(dst);
        if (!v) return;
        var d = projectArc(project, a, v, 0.16);
        if (!d || project(v)[2] < 0.05) return;
        var outside = arcPoints(a, v, 0.16).map(project).some(function (q) {
          return Math.hypot(q[0] - CX, q[1] - CY) > R + 14;
        });
        if (outside) return;
        spokes++;
        svgEl("path", { d: d, "class": "sr-globe-spoke", "data-spoke": fromIso + "-" + dst }, net);
        var p = project(v);
        if (p[2] >= 0) svgEl("circle", { cx: fmt(p[0]), cy: fmt(p[1]), r: 3, "class": "sr-globe-hub" }, net);
      });
    }
    if (a && b) {
      var arcD = projectArc(project, a, b, 0.28);
      if (arcD) {
        svgEl("path", { d: arcD, "class": "ne-route-glow sr-globe-route-glow" }, overlay);
        svgEl("path", { d: arcD, "class": "ne-route-arc sr-globe-route", filter: "url(#srGlobeGlow)" }, overlay);
      }
      [[a, "send"], [b, "recv"]].forEach(function (pair) {
        var p = project(pair[0]);
        if (p[2] < -0.02) return;
        var g = svgEl("g", { "class": "ne-pin ne-pin-" + pair[1] + " sr-globe-pin", transform: "translate(" + fmt(p[0]) + "," + fmt(p[1]) + ")" }, overlay);
        svgEl("circle", { r: 13, "class": "sr-globe-pulse sr-globe-pulse-" + pair[1] }, g);
        svgEl("circle", { r: 8, "class": "ne-pin-ring" }, g);
        svgEl("circle", { r: 4.4, "class": "ne-pin-core" }, g);
      });
    }
  }

  return { render: renderGlobe, renderFlat: render, hasCountry: function (iso) { return !!COUNTRIES[iso]; } };
})();
