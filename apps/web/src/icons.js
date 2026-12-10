import BOXES from "./iconBoxes.js";
// Bold colour mapping — replaces the old washed pastel accents with vivid saturated
// colours so the widget glyphs read as bold, autogram-style icons.
const BOLD = {
  '#E3DBFB':'#5B4BE0', '#C9F1DC':'#12A05A', '#FFD9C9':'#E8611B',
  '#F4B8A6':'#E13A8A', '#F4B898':'#E13A8A', '#ECA6A6':'#E23B2E',
  '#9CD8B6':'#12A05A', '#A8B1E6':'#2B5CE6', '#A2CDBA':'#12876A',
  '#FCEFC9':'#E0A106', '#F4D8A6':'#E0A106',
};
const GLYPHS = {
  '3x3 Dot Grid': '<circle cx="-8" cy="5" r="1.5" fill="currentColor"/><circle cx="0" cy="5" r="1.5" fill="currentColor"/><circle cx="8" cy="5" r="1.5" fill="currentColor"/>\n    <circle cx="-8" cy="13" r="1.5" fill="currentColor"/><circle cx="0" cy="13" r="1.5" fill="currentColor"/><circle cx="8" cy="13" r="1.5" fill="currentColor"/>\n    <circle cx="-8" cy="21" r="1.5" fill="currentColor"/><circle cx="0" cy="21" r="1.5" fill="currentColor"/><circle cx="8" cy="21" r="1.5" fill="currentColor"/>',
  'Background': '<rect x="-16" y="-12" width="32" height="24" rx="3" class="sketch"/><path d="M-16,8 L-8,0 L-2,6 L4,-2 L16,12" class="sketch-thin"/><circle cx="8" cy="-6" r="3" class="sketch-thin"/>',
  'Bar Chart': '<path d="M-12,22 L12,22" class="sketch"/>\n    <rect x="-10" y="14" width="4" height="8" class="sketch-thin"/>\n    <rect x="-3" y="6" width="4" height="16" class="sketch-thin"/>\n    <rect x="4" y="2" width="4" height="20" class="sketch-thin"/>',
  'Calendar': '<rect x="-10" y="4" width="20" height="6" rx="2" fill="#E3DBFB" class="pastel"/><rect x="-10" y="4" width="20" height="18" rx="2" class="sketch"/>\n    <path d="M-6,1 L-6,7 M6,1 L6,7" class="sketch"/>\n    <path d="M-10,10 L10,10" class="sketch"/>\n    <circle cx="-4" cy="14" r="1" fill="currentColor"/><circle cx="0" cy="14" r="1" fill="currentColor"/><circle cx="4" cy="14" r="1" fill="currentColor"/>\n    <circle cx="-4" cy="18" r="1" fill="currentColor"/><circle cx="0" cy="18" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/>',
  'Clock Face': '<circle cx="0" cy="13" r="12" fill="#C9F1DC" class="pastel"/><circle cx="0" cy="13" r="12" class="sketch"/>\n    <path d="M0,13 L5,8 M0,13 L-3,13" class="sketch"/>\n    <path d="M0,3 L0,5 M0,21 L0,23 M8,13 L10,13 M-10,13 L-8,13" class="sketch-thin"/>',
  'Dice': '<path d="M-10,4 L0,-4 L12,2 L2,10 Z" fill="#FFD9C9" class="pastel"/><path d="M-10,4 L2,10 L2,24 L-10,18 Z" class="sketch"/>\n    <path d="M-10,4 L0,-4 L12,2 L2,10 Z" class="sketch"/>\n    <path d="M2,10 L12,2 L12,16 L2,24 Z" class="sketch"/>\n    <circle cx="-4" cy="14" r="1.5" fill="currentColor" />\n    <circle cx="7" cy="8" r="1.5" fill="currentColor" />\n    <circle cx="7" cy="18" r="1.5" fill="currentColor" />',
  'Document': '<rect x="-12" y="-16" width="24" height="30" rx="3" fill="#C9F1DC" class="pastel"/><rect x="-12" y="-16" width="24" height="30" rx="3" class="sketch"/><path d="M-12,-8 L12,-8 M-12,-2 L12,-2 M-12,4 L8,4" class="sketch-thin"/>',
  'Draw': '<path d="M-10,0 C5,-15 25,-5 20,20 C10,30 -20,25 -10,0 Z" fill="#F4B8A6" class="pastel" />\n    <path d="M-6,18 L10,-2 L16,3 L0,23 Z" class="sketch"/>\n    <path d="M-6,18 L-12,25 L0,23 Z" class="sketch"/>\n    <path d="M-3,14 L13,2" class="sketch-thin"/>\n    <path d="M0,17 L16,5" class="sketch-thin"/>\n    <path d="M-6,18 L-9,22 L-3,20 Z" fill="currentColor"/>',
  'Embed': '<path d="M-18,-4 Q-22,-4 -22,2 Q-22,6 -26,6 Q-22,6 -22,10 Q-22,16 -18,16" class="sketch"/>\n    <path d="M-10,-1 L-16,6 L-10,13" class="sketch"/>\n    <path d="M-2,-2 L-6,14" class="sketch"/>\n    <path d="M4,-1 L10,6 L4,13" class="sketch"/>\n    <path d="M18,-4 Q22,-4 22,2 Q22,6 26,6 Q22,6 22,10 Q22,16 18,16" class="sketch"/>',
  'Event Counter': '<rect x="-14" y="-8" width="28" height="10" fill="#ECA6A6" class="pastel" rx="2" />\n    <rect x="-14" y="-4" width="28" height="24" rx="2" class="sketch"/>\n    <path d="M-8,-8 L-8,-1 M8,-8 L8,-1" class="sketch"/>\n    <path d="M-14,4 L14,4 M-7,4 L-7,20 M0,4 L0,20 M7,4 L7,20 M-14,12 L14,12" class="sketch-thin"/>',
  'Map': '<path d="M-17,-11 L-6,-15 L6,-11 L17,-15 L17,11 L6,15 L-6,11 L-17,15 Z" fill="#C9F1DC" class="sketch"/><path d="M-6,-15 L-6,11 M6,-11 L6,15" class="sketch-thin"/><path d="M-12,7 Q-5,-5 2,2 Q8,8 13,-5" class="sketch-thin" stroke-dasharray="2.5 3"/>',
  'Thermometer': '<rect x="-5" y="-18" width="10" height="26" rx="5" class="sketch"/><circle cx="0" cy="13" r="8" fill="#F4B898" class="sketch"/><path d="M0,-8 L0,10" stroke="#E23B2E" stroke-width="3.5" stroke-linecap="round"/><path d="M6,-12 L10,-12 M6,-6 L10,-6 M6,0 L10,0" class="sketch-thin"/>',
  'Cup': '<path d="M-14,-15 L12,-15 L10,17 Q10,19 8,19 L-10,19 Q-12,19 -12,17 Z" class="sketch"/><path d="M-12.5,1 L10.8,1 L10,17 Q10,19 8,19 L-10,19 Q-12,19 -12,17 Z" fill="#BFE3F7"/><path d="M12,-9 Q19,-8 18,1 Q17,7 11,8" class="sketch"/><path d="M-12,-7 L-6,-7 M-12,1 L-4,1 M-12,9 L-6,9" class="sketch-thin"/>',
  'Cloud': '<path d="M-14,10 Q-22,10 -22,2 Q-22,-6 -13,-6 Q-11,-16 0,-16 Q12,-16 13,-5 Q22,-5 22,3 Q22,10 14,10 Z" fill="#DDE8FB" class="sketch"/><path d="M-10,4 L-2,4 M2,4 L10,4" class="sketch-thin"/>',
  'Door': '<rect x="-11" y="-18" width="22" height="36" rx="2" class="sketch"/><rect x="-7" y="-14" width="14" height="13" rx="1" fill="#C9F1DC" class="sketch-thin"/><circle cx="6" cy="4" r="1.8" fill="currentColor"/><path d="M-16,18 L16,18" class="sketch"/>',
  'Venn': '<circle cx="-6" cy="0" r="13" fill="#2B5CE6" fill-opacity=".18" class="sketch"/><circle cx="6" cy="0" r="13" fill="#E8611B" fill-opacity=".18" class="sketch"/>',
  'Cubes': '<rect x="-19" y="-3" width="13" height="13" rx="2" fill="#E23B2E" class="sketch"/><rect x="-6" y="-3" width="13" height="13" rx="2" fill="#F5C518" class="sketch"/><rect x="7" y="-3" width="13" height="13" rx="2" fill="#2B6FE6" class="sketch"/><circle cx="-12.5" cy="3.5" r="2.4" class="sketch-thin"/><circle cx="0.5" cy="3.5" r="2.4" class="sketch-thin"/><circle cx="13.5" cy="3.5" r="2.4" class="sketch-thin"/>',
  'Poster': '<rect x="-18" y="-15" width="36" height="30" rx="2" fill="#BFE3F7" class="sketch"/><path d="M-18,9 L-7,-3 L1,5 L7,0 L18,10 L18,15 L-18,15 Z" fill="#7BC67E" class="sketch-thin"/><circle cx="9" cy="-7" r="3.5" fill="#FFB020"/><path d="M0,-15 L0,15 M-18,0 L18,0" class="sketch-thin" stroke-dasharray="2.5 2"/>',
  'Bubble Letters': '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-16,13 L-9,-11 L-2,13 M-13,4 L-5,4" stroke="#1d2530" stroke-width="10"/><path d="M-16,13 L-9,-11 L-2,13 M-13,4 L-5,4" stroke="#F26CAD" stroke-width="6"/><circle cx="10" cy="6" r="6" stroke="#1d2530" stroke-width="10"/><circle cx="10" cy="6" r="6" stroke="#4A90F0" stroke-width="6"/></g>',
  'Certificate': '<rect x="-19" y="-13" width="38" height="26" rx="2" fill="#FFF6DD" class="sketch"/><path d="M-13,-6 L7,-6 M-13,0 L3,0 M-13,6 L-2,6" class="sketch-thin"/><path d="M8,9 L5,19 L9.5,16.5 L13,19 L12.5,9 Z" fill="#E23B2E"/><circle cx="11" cy="7" r="5.5" fill="#F5C518" class="sketch-thin"/>',
  'Steps': '<path d="M-18,15 L-18,7 L-9,7 L-9,-1 L0,-1 L0,-9 L9,-9 L9,-17 L18,-17 L18,15 Z" fill="#B9D7F7" class="sketch"/><path d="M-15,1 L-4,-8 M-8,-8.5 L-4,-8 L-4.5,-4" class="sketch-thin"/>',
  'Grip': '<circle cx="-5" cy="-11" r="2.4" fill="currentColor"/><circle cx="5" cy="-11" r="2.4" fill="currentColor"/><circle cx="-5" cy="0" r="2.4" fill="currentColor"/><circle cx="5" cy="0" r="2.4" fill="currentColor"/><circle cx="-5" cy="11" r="2.4" fill="currentColor"/><circle cx="5" cy="11" r="2.4" fill="currentColor"/>',
  'Smaller': '<path d="M-13,0 L13,0" class="sketch"/>',
  'Bigger': '<path d="M-13,0 L13,0 M0,-13 L0,13" class="sketch"/>',
  'Copy': '<rect x="-13" y="-6" width="18" height="19" rx="4" class="sketch"/><path d="M-6,-6 L-6,-9 Q-6,-13 -2,-13 L9,-13 Q13,-13 13,-9 L13,2 Q13,6 9,6 L5,6" class="sketch"/>',
  'Close': '<path d="M-11,-11 L11,11 M11,-11 L-11,11" class="sketch"/>',
  'Cake': '<rect x="-16" y="0" width="32" height="16" rx="3" fill="#F7B6C9" class="sketch"/><path d="M-16,5 Q-10,9 -4,5 T8,5 T16,5" class="sketch-thin"/><path d="M-6,0 L-6,-9 M6,0 L6,-9" class="sketch"/><path d="M-6,-13 Q-8,-16 -6,-19 Q-4,-16 -6,-13 Z M6,-13 Q4,-16 6,-19 Q8,-16 6,-13 Z" fill="#FFB020"/>',
  'Compass': '<circle cx="0" cy="0" r="16" class="sketch"/><path d="M0,-12 L4,0 L0,12 L-4,0 Z" fill="#F4B898" class="sketch"/><path d="M-12,0 L-7,0 M7,0 L12,0" class="sketch-thin"/><circle cx="0" cy="0" r="1.6" fill="currentColor"/>',
  'Flag': '<path d="M-8,0 L-8,26" class="sketch"/>\n    <path d="M-8,2 Q2,-2 8,2 Q14,6 18,2 L18,12 Q14,16 8,12 Q2,8 -8,12 Z" fill="#F4B898" class="sketch"/>',
  'Group Maker': '<path d="M-10,-5 C10,-20 25,5 15,20 C5,30 -20,20 -10,-5 Z" fill="#9CD8B6" class="pastel" />\n    <circle cx="-5" cy="0" r="7" class="sketch"/>\n    <path d="M-18,20 Q-5,8 8,20" class="sketch"/>\n    <circle cx="12" cy="5" r="6" class="sketch"/>\n    <path d="M6,5 C6,-5 18,-5 18,5 C18,10 16,12 12,12 C8,12 6,10 6,5" class="sketch"/>\n    <path d="M2,25 Q12,15 22,25" class="sketch"/>',
  'Hourglass': '<!-- Blue Active Ring -->\n    <circle cx="0" cy="13" r="15" stroke="#A8B1E6" stroke-width="3" fill="none" class="pastel"/>\n    <path d="M-8,2 L8,2 M-8,24 L8,24" class="sketch"/>\n    <path d="M-6,2 L-6,4 C-6,10 6,10 6,4 L6,2 Z" fill="#ECA6A6" opacity="0.6"/>\n    <path d="M-6,24 L-6,22 C-6,16 6,16 6,22 L6,24 Z" class="sketch"/>\n    <path d="M-6,2 L6,24 M6,2 L-6,24" class="sketch"/>',
  'Hyperlink': '<path d="M-20,-5 C-5,-20 15,-15 20,0 C10,25 -25,25 -20,-5 Z" fill="#A8B1E6" class="pastel"/><g transform="rotate(-45 0 6)"><rect x="-14" y="2" width="16" height="8" rx="4" class="sketch"/><rect x="-2" y="-2" width="16" height="8" rx="4" class="sketch"/></g>',
  'Image Gallery': '<rect x="-14" y="-6" width="22" height="16" rx="3" class="sketch"/><rect x="-6" y="-14" width="22" height="16" rx="3" class="sketch"/><circle cx="-12" cy="-12" r="2" class="sketch-thin"/>',
  'Lock': '<rect x="-12" y="0" width="24" height="18" rx="4" class="sketch"/><path d="M-8,0 V-6 C-8,-12 8,-12 8,-6 V0" class="sketch"/><circle cx="0" cy="8" r="3" fill="currentColor"/>',
  'Mountain Photo': '<rect x="-14" y="2" width="28" height="20" rx="2" class="sketch"/>\n    <circle cx="-5" cy="8" r="2" class="sketch-thin"/>\n    <path d="M-14,18 L-6,10 L2,18 L8,12 L14,18" class="sketch-thin"/>',
  'Music': '<circle cx="-8" cy="8" r="7" class="sketch"/><path d="M0,2 L14,-6 M0,2 V16 M14,-6 V8" class="sketch"/><circle cx="-3" cy="16" r="3" class="sketch-thin"/><circle cx="11" cy="8" r="3" class="sketch-thin"/>',
  'PDF': '<path d="M-10,-20 C10,-16 16,-6 14,8 C8,20 -14,16 -10,-20 Z" fill="#ECA6A6" class="pastel"/><rect x="-12" y="-16" width="24" height="30" rx="3" class="sketch"/><path d="M-12,-8 L12,-8 M-12,-2 L12,-2" class="sketch-thin"/>',
  'Paintbrush': '<path d="M-8,14 L8,-2 L14,4 L-2,20 Z" class="sketch"/>\n    <path d="M-8,14 L-12,22 C-14,26 -6,22 -2,20 Z" fill="#F4B898" class="sketch"/>\n    <path d="M-12,22 Q-10,24 -6,24" class="sketch"/>',
  'QR Code': '<rect x="-16" y="-16" width="12" height="12" rx="2" class="sketch"/><rect x="4" y="-16" width="12" height="12" rx="2" class="sketch"/><rect x="-16" y="4" width="12" height="12" rx="2" class="sketch"/><circle cx="10" cy="10" r="2.5" fill="currentColor"/><circle cx="-10" cy="10" r="2.5" fill="currentColor"/><circle cx="10" cy="-10" r="2.5" fill="currentColor"/>',
  'Random Name': '<path d="M-18,-12 H12 M12,-12 L8,-16 M12,-12 L8,-8" class="sketch"/><path d="M18,12 H-12 M-12,12 L-8,8 M-12,12 L-8,16" class="sketch"/>',
  'Scoreboard': '<rect x="-18" y="-4" width="36" height="22" fill="#A2CDBA" class="pastel" rx="2" />\n    <rect x="-18" y="-4" width="36" height="24" rx="2" class="sketch"/>\n    <path d="M-10,-8 L-10,-4 M10,-8 L10,-4" class="sketch"/>',
  'Sound Wave': '<path d="M-12,12 L-12,16 M-8,8 L-8,20 M-4,2 L-4,26 M0,10 L0,18 M4,6 L4,22 M8,12 L8,16" class="sketch"/>',
  'Stickers': '<circle cx="0" cy="6" r="16" class="sketch"/>\n    <path d="M-7,1 Q-5,-2 -3,1" class="sketch"/>\n    <path d="M3,1 Q5,-2 7,1" class="sketch"/>\n    <path d="M-6,8 Q0,16 6,8" class="sketch"/>',
  'Stopwatch': '<circle cx="0" cy="8" r="15" fill="#FCEFC9" class="pastel"/><circle cx="0" cy="8" r="15" class="sketch"/>\n    <circle cx="0" cy="8" r="11" class="sketch-thin"/>\n    <path d="M-3,-10 L3,-10 L3,-7 L-3,-7 Z" class="sketch"/>\n    <path d="M10,-2 L14,-6" class="sketch"/>\n    <path d="M-10,-2 L-14,-6" class="sketch"/>\n    <path d="M0,8 L4,2" class="sketch"/>',
  'Text': '<path d="M-16,-10 L16,-10 M-16,0 L16,0 M-16,10 L8,10" class="sketch"/>',
  'Theme': '<circle cx="0" cy="0" r="14" class="sketch"/><circle cx="-7" cy="-7" r="3" fill="#9CD8B6"/><circle cx="7" cy="-7" r="3" fill="#ECA6A6"/><circle cx="-7" cy="7" r="3" fill="#F4B898"/><circle cx="7" cy="7" r="3" fill="#A8B1E6"/>',
  'Timetable': '<rect x="-16" y="-12" width="32" height="24" rx="3" class="sketch"/><path d="M-16,-4 L16,-4 M-6,-12 L-6,12 M4,-12 L4,12" class="sketch-thin"/>',
  'Traffic Light': '<rect x="-6" y="0" width="12" height="26" rx="3" class="sketch"/>\n    <circle cx="0" cy="5" r="2.5" fill="#ECA6A6" class="sketch-thin"/>\n    <circle cx="0" cy="13" r="2.5" fill="#F4D8A6" class="sketch-thin"/>\n    <circle cx="0" cy="21" r="2.5" fill="#9CD8B6" class="sketch-thin"/>',
  'Video': '<path d="M-10,-5 C15,-10 30,5 20,25 C0,35 -20,20 -10,-5 Z" fill="#F4B898" class="pastel" />\n    <rect x="-12" y="0" width="22" height="16" rx="2" class="sketch"/>\n    <circle cx="-5" cy="-2" r="4" class="sketch"/>\n    <circle cx="5" cy="-2" r="4" class="sketch"/>\n    <path d="M10,4 L20,-2 L20,18 L10,12 Z" class="sketch"/>',
  'Visual Timer': '<circle cx="0" cy="5" r="16" class="sketch"/>\n    <path d="M0,5 L8,-3" class="sketch"/>\n    <circle cx="0" cy="5" r="2" fill="currentColor"/>\n    <path d="M0,-11 L0,-7" class="sketch-thin"/>\n    <path d="M12,18 A 20 20 0 0 0 20,0" class="sketch-thin"/>\n    <path d="M16,-2 L20,0 L22,4" class="sketch-thin"/>',
  'Webcam': '<path d="M-12,24 C-5,18 5,18 12,24" class="sketch"/>\n    <path d="M-18,24 L18,24" class="sketch"/>\n    <circle cx="0" cy="4" r="12" class="sketch"/>\n    <circle cx="0" cy="4" r="4" class="sketch"/>',
  'plus': '<path d="M-9,0 L9,0 M0,-9 L0,9" class="sketch"/>',
  'search': '<circle cx="0" cy="0" r="9" class="sketch"/><path d="M7 7 L16 16" class="sketch"/>',
  'arrow-left': '<path d="M8,-10 L-6,0 L8,10" class="sketch"/>',
  'bell': '<path d="M0,-12 C-7,-12 -7,-4 0,-4 C7,-4 7,-12 0,-12 Z M0,6 C-3,6 -4,5 -6,5 L6,5 C4,5 3,6 0,6 Z" class="sketch"/>',
  'Widget Library': '<rect x="-16" y="-16" width="14" height="14" rx="3" class="sketch"/><rect x="2" y="-16" width="14" height="14" rx="3" class="sketch"/><rect x="-16" y="2" width="14" height="14" rx="3" class="sketch"/><rect x="2" y="2" width="14" height="14" rx="3" class="sketch"/>',
  'Work Symbols': '<rect x="-14" y="-4" width="28" height="18" rx="3" class="sketch"/><path d="M-8,-4 V-8 C-8,-12 8,-12 8,-8 V-4" class="sketch"/><path d="M-14,4 L14,4" class="sketch-thin"/>',
  'Home': '<path d="M-16,6 L0,-14 L16,6" class="sketch"/><path d="M-11,1 L-11,18 L11,18 L11,1" class="sketch"/><path d="M-4,18 L-4,11 L4,11 L4,18" class="sketch-thin"/>',
  'Layout': '<rect x="-17" y="-17" width="34" height="34" rx="3" class="sketch"/><path d="M-17,-6 L17,-6" class="sketch"/><path d="M-6,-17 L-6,-6 M6,-17 L6,-6" class="sketch-thin"/>',
  'Note': '<path d="M-12,-16 L12,-16 L12,4 L-4,20 L-12,20 Z" class="sketch"/><path d="M-4,4 L-4,20 L12,4 Z" class="sketch-thin"/><path d="M-7,-9 L7,-9 M-7,-4 L4,-4" class="sketch-thin"/>',
  'Sparkle': '<path d="M0,-19 L3.5,-5.5 L19,0 L3.5,5.5 L0,19 L-3.5,5.5 L-19,0 L-3.5,-5.5 Z" class="sketch"/><circle cx="13" cy="-13" r="1.5" fill="currentColor"/>',
  'Star': '<path d="M0,-20 L5.5,-7.5 L19,-7.5 L8.5,1 L12.5,14 L0,6.5 L-12.5,14 L-8.5,1 L-19,-7.5 L-5.5,-7.5 Z" class="sketch"/>',
  'Gear': '<circle cx="0" cy="0" r="6.5" class="sketch"/><path d="M0,-15 L0,-11 M0,11 L0,15 M-15,0 L-11,0 M11,0 L15,0 M-10.5,-10.5 L-7.5,-7.5 M7.5,7.5 L10.5,10.5 M10.5,-10.5 L7.5,-7.5 M-7.5,7.5 L-10.5,10.5" class="sketch"/>',
  'Store': '<path d="M-15,-15 L-17,-5 L17,-5 L15,-15 Z" class="sketch"/><path d="M-15,-15 L-15,15 L15,15 L15,-15" class="sketch-thin"/><path d="M-5,-5 L-5,15 M5,-5 L5,15" class="sketch-thin"/>',
  'Help': '<circle cx="0" cy="0" r="17" class="sketch"/><path d="M-6,-6 C-6,-10 6,-10 6,-6 C6,-3 1,-3 0,0" class="sketch"/><circle cx="0" cy="7" r="1.6" fill="currentColor"/>',
  'Briefcase': '<rect x="-16" y="-8" width="32" height="24" rx="3" class="sketch"/><path d="M-8,-8 L-8,-14 C-8,-17 8,-17 8,-14 L8,-8" class="sketch"/><path d="M-16,3 L16,3" class="sketch-thin"/>',
  'Math': '<path d="M-17,-15 L-5,-3 M-5,-15 L-17,-3" class="sketch"/><path d="M3,-15 L15,-15" class="sketch"/><path d="M-17,0 L-5,0 M-11,-6 L-11,6" class="sketch"/><path d="M3,0 L15,0" class="sketch"/><circle cx="6" cy="-9" r="1.8" fill="currentColor"/><circle cx="6" cy="9" r="1.8" fill="currentColor"/>',

  // ---- Activity kind glyphs (ink line-art, minimal colour) ----
  'Abacus': '<rect x="-18" y="-14" width="4" height="28" rx="1" class="sketch"/><rect x="14" y="-14" width="4" height="28" rx="1" class="sketch"/><path d="M-14,-7 L14,-7 M-14,2 L14,2 M-14,11 L14,11" class="sketch-thin"/><circle cx="-6" cy="-7" r="3.2" class="sketch"/><circle cx="6" cy="2" r="3.2" class="sketch"/><circle cx="-2" cy="11" r="3.2" class="sketch"/>',
  'Board Game': '<rect x="-15" y="-15" width="30" height="30" rx="3" class="sketch"/><path d="M-15,-5 L15,-5 M-15,5 L15,5 M-5,-15 L-5,15 M5,-15 L5,15" class="sketch-thin"/><circle cx="-9" cy="-11" r="3.5" class="sketch"/><circle cx="9" cy="11" r="3.5" class="sketch"/>',
  'Book': '<path d="M-16,-10 C-10,-14 -3,-14 0,-10 C3,-14 10,-14 16,-10 L16,12 C10,9 3,9 0,13 C-3,9 -10,9 -16,12 Z" class="sketch"/><path d="M0,-10 L0,13" class="sketch-thin"/><path d="M-11,-4 L-4,-4 M11,-5 L4,-5" class="sketch-thin"/>',
  'Flash Cards': '<g transform="rotate(8 0 0)"><rect x="-14" y="0" width="22" height="14" rx="2.5" class="sketch-thin"/></g><rect x="-11" y="-4" width="22" height="14" rx="2.5" class="sketch"/><rect x="-8" y="-1" width="2.5" height="7" class="sketch-thin"/><rect x="-3" y="-1" width="2.5" height="7" class="sketch-thin"/>',
  'Gamepad': '<path d="M-17,1 C-17,-7 -13,-10 -6,-10 L6,-10 C13,-10 17,-7 17,1 L17,5 C17,11 11,14 7,10 L5,8 L-5,8 L-7,10 C-11,14 -17,11 -17,5 Z" class="sketch"/><path d="M-8,-1 L-4,-1 M-6,-3 L-6,1" class="sketch-thin"/><circle cx="7" cy="-1" r="2.5" class="sketch-thin"/><circle cx="12" cy="3" r="2.5" class="sketch-thin"/>',
  'Letter': '<rect x="-14" y="-13" width="28" height="26" rx="4" class="sketch"/><path d="M-9,4 L-4,-7 L1,4 M-7.5,-1 L-0.5,-1" class="sketch"/><path d="M5,4 L5,-3 L10,-3" class="sketch-thin"/>',
  'Number Grid': '<rect x="-14" y="-13" width="28" height="26" rx="4" class="sketch"/><path d="M-8,-3 L-4,-7 L-4,5" class="sketch"/><ellipse cx="5" cy="-1" rx="4" ry="6" class="sketch-thin"/>',
  'Money': '<circle cx="0" cy="0" r="15" class="sketch"/><circle cx="0" cy="0" r="11" class="sketch-thin"/><path d="M0,-8 L0,8" class="sketch"/><path d="M-4,-5 C-4,-8 4,-8 5,-5 C6,-2 3,-1 0,0 C-3,1 -6,2 -5,5 C-4,8 4,8 4,5" class="sketch-thin"/>',
  'Puzzle': '<path d="M-11,-11 L-4,-11 C-4,-15 4,-15 4,-11 L11,-11 L11,-2 C14,-2 14,2 11,2 L11,11 L-11,11 Z" class="sketch"/>',
  'Shapes': '<path d="M-5,-15 L2,-6 L-12,-6 Z" class="sketch"/><rect x="4" y="-13" width="11" height="11" rx="2" class="sketch"/><circle cx="-9" cy="8" r="7" class="sketch"/><path d="M-14,-6 L-4,-6 M7,-8 L9,-8" class="sketch-thin"/>',
  'Slides': '<rect x="-16" y="-11" width="32" height="20" rx="2" class="sketch"/><path d="M-16,-4 L16,-4" class="sketch-thin"/><path d="M-1,-11 L-1,9 M-4,9 L2,9" class="sketch-thin"/><rect x="-9" y="-8" width="7" height="1.6" fill="currentColor"/><rect x="-9" y="-4" width="11" height="1.6" fill="currentColor"/>',
  'Number Ball': '<circle cx="0" cy="0" r="13" fill="#FCEFC9" class="pastel"/><circle cx="0" cy="0" r="13" class="sketch"/><circle cx="0" cy="0" r="7.5" class="sketch-thin"/><path d="M-3.6,-2.4 L-2,-3.6 L-2,3.6 M0.6,-2.6 C2.2,-4.4 4.6,-3.2 3.6,-1 L0.8,3.6 L4.6,3.6" class="sketch-thin"/>',
  'Tree': '<path d="M-12,2 C-18,-6 -10,-16 -2,-13 C2,-20 14,-16 12,-7 C19,-3 14,8 6,5 C2,9 -9,8 -12,2 Z" fill="#9CD8B6" class="pastel"/><path d="M-12,2 C-18,-6 -10,-16 -2,-13 C2,-20 14,-16 12,-7 C19,-3 14,8 6,5 C2,9 -9,8 -12,2 Z" class="sketch"/><path d="M0,20 L0,5 M0,10 L-6,4 M0,8 L5,2" class="sketch"/><path d="M-11,20 L11,20" class="sketch-thin"/>',
  'Trophy': '<path d="M-10,-16 L10,-16 L10,-6 C10,3 5,7 0,7 C-5,7 -10,3 -10,-6 Z" class="sketch"/><path d="M-10,-12 L-16,-12 C-16,-4 -13,-1 -9,-1 M10,-12 L16,-12 C16,-4 13,-1 9,-1" class="sketch-thin"/><path d="M0,7 L0,13 M-8,18 L8,18 L6,13 L-6,13 Z" class="sketch"/>',
  'Tiles': '<rect x="-13" y="11" width="9" height="9" rx="1.5" class="sketch"/><rect x="-2" y="4" width="9" height="16" rx="1.5" class="sketch"/><rect x="-13" y="-3" width="9" height="9" rx="1.5" class="sketch"/><rect x="-2" y="-14" width="9" height="11" rx="1.5" class="sketch"/>',
};
// Each glyph sits somewhere different in its 60-unit canvas, so frame it by its measured bounds
// (iconBoxes.js, from tools/icon-boxes.mjs): centred, filling the icon's square with a small margin.
function viewBoxFor(key) {
  const b = BOXES[key];
  if (!b) return "-30 -30 60 60";
  const side = Math.max(b[2], b[3]) * 1.2;
  const cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
  return [cx - side / 2, cy - side / 2, side, side].map((n) => Math.round(n * 100) / 100).join(" ");
}
export function icon(name, size) {
  const key = GLYPHS[name] ? name : "Widget Library";
  const bold = (GLYPHS[key] || "").replace(/#[0-9A-Fa-f]{6}/g, (m) => BOLD[m] || m);
  return "<svg viewBox=\"" + viewBoxFor(key) + "\" width=\"" + size + "\" height=\"" + size + "\" fill=\"none\" style=\"overflow:visible\">" + bold + "</svg>";
}
export default GLYPHS;
