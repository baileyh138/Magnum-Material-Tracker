/* Common material names: the electrical commodities a crew asks for, whether or not the yard or the takeoff has them yet.
   They are offered when someone types a material name. Each entry is [name, type, unit]. Conduit, wire and cable are
   counted by the foot (FT). Everything else is counted each (EA).
   The names follow the yard list: size first, then what it is, in capitals. To add more, add a line below. */
(function () {
  'use strict';
  const out = [], seen = new Set();
  const PVC = 'PVC', CF = 'CONDUIT & FITTINGS', WIRE = 'WIRE', HW = 'HARDWARE', CS = 'CON-SUPPLIES', TRAY = 'CABLE TRAY', LT = 'LIGHTING';
  const U = 'EA', FT = 'FT';

  function add(type, unit, name) {
    const n = String(name).replace(/\s+/g, ' ').trim().toUpperCase();
    if (!n || seen.has(n)) return;
    seen.add(n);
    out.push([n, type, unit]);
  }
  // One name for every combination: {0} is taken from the first list, {1} from the second, and so on.
  function each(type, unit, pattern) {
    const lists = Array.prototype.slice.call(arguments, 3);
    (function walk(i, picked) {
      if (i === lists.length) { add(type, unit, pattern.replace(/\{(\d)\}/g, (m, k) => picked[Number(k)])); return; }
      for (const v of lists[i]) walk(i + 1, picked.concat([v]));
    })(0, []);
  }
  function all(type, unit, names) { for (const n of names) add(type, unit, n); }

  // Conduit trade sizes.
  const T12 = ['1/2', '3/4', '1', '1-1/4', '1-1/2', '2', '2-1/2', '3', '3-1/2', '4', '5', '6'];
  const T10 = T12.slice(0, 10);          // through 4"
  const T6 = T12.slice(0, 6);            // through 2"
  const T2UP = T12.slice(5);             // 2" and up
  const DUCT = ['2', '3', '4', '5', '6'];
  const FLEX = ['3/8', '1/2', '3/4', '1', '1-1/4', '1-1/2', '2', '2-1/2', '3', '4'];
  const FLEX2 = FLEX.slice(0, 7);        // through 2"
  // Large-radius elbows, by conduit size.
  const RADII = { '1': ['24', '36'], '1-1/4': ['24', '36'], '1-1/2': ['24', '36'], '2': ['24', '36', '48'], '2-1/2': ['24', '36', '48'],
    '3': ['24', '36', '48'], '3-1/2': ['24', '36', '48'], '4': ['24', '36', '48', '60'], '5': ['36', '48', '60'], '6': ['36', '48', '60'] };
  // Reducers: larger size, smaller size.
  const STEPS = [['3/4', '1/2'], ['1', '1/2'], ['1', '3/4'], ['1-1/4', '3/4'], ['1-1/4', '1'], ['1-1/2', '1'], ['1-1/2', '1-1/4'], ['2', '1'],
    ['2', '1-1/4'], ['2', '1-1/2'], ['2-1/2', '2'], ['3', '2'], ['3', '2-1/2'], ['4', '2'], ['4', '3'], ['5', '4'], ['6', '4'], ['6', '5']];

  /* ---------- PVC conduit and fittings ---------- */
  each(PVC, FT, '{0}" PVC SCH {1} CONDUIT {2}\'', T12, ['40', '80'], ['10', '20']);
  each(PVC, U, '{0}" PVC SCH {1} {2}° ELBOW', T12, ['40', '80'], ['90', '45', '30']);
  each(PVC, U, '{0}" PVC SCH 40 {1}° ELBOW', T2UP, ['22-1/2', '11-1/4']);
  for (const s of Object.keys(RADII)) {
    each(PVC, U, s + '" PVC SCH {0} 90° ELBOW, {1}"R', ['40', '80'], RADII[s]);
    each(PVC, U, s + '" PVC SCH 40 45° ELBOW, {0}"R', RADII[s]);
  }
  each(PVC, U, '{0}" PVC {1}', T12, ['COUPLING', 'LONGLINE COUPLING', 'EXPANSION COUPLING', 'REPAIR COUPLING', 'MALE ADAPTERS', 'FEMALE ADAPTERS',
    'END CAPS', '2-HOLE STRAP']);
  each(PVC, U, '{0}" PVC END BELLS', T12.slice(2));
  each(PVC, U, '{0}" PVC 5° COUPLING', T2UP);
  each(PVC, U, '{0}" DUCT PLUG', T2UP);
  each(PVC, U, '{0}" PVC {1} CONDUIT BODY', T10, ['LB', 'LL', 'LR', 'T', 'C']);
  for (const p of STEPS) add(PVC, U, p[0] + '" X ' + p[1] + '" PVC REDUCER BUSHING');
  each(PVC, U, '{0} PVC JUNCTION BOX', ['4" X 4" X 2"', '4" X 4" X 4"', '6" X 6" X 4"', '6" X 6" X 6"', '8" X 8" X 4"', '8" X 8" X 7"', '12" X 12" X 4"', '12" X 12" X 6"']);
  each(PVC, U, 'PVC FS BOX 1-GANG, {0}" HUBS', ['1/2', '3/4', '1']);
  each(PVC, U, '{0}" X {1}" DUCT SPACER {2}', DUCT, ['1-1/2', '2', '3'], ['BASES', 'INTERMEDIATES']);
  each(PVC, FT, '{0}" PVC {1} DUCT 20\'', DUCT, ['DB-120', 'EB-20', 'EB-35']);
  each(PVC, FT, '{0}" HDPE CONDUIT, SDR {1}', ['1', '1-1/4', '1-1/2', '2', '3', '4', '6'], ['11', '13.5']);
  each(PVC, U, '{0}" HDPE COUPLING', ['1', '1-1/4', '1-1/2', '2', '3', '4', '6']);
  each(CF, FT, '{0}" FIBERGLASS CONDUIT 20\'', DUCT);
  each(CF, U, '{0}" FIBERGLASS 90° ELBOW, {1}"R', DUCT, ['36', '48']);
  each(CF, U, '{0}" FIBERGLASS TO PVC ADAPTER', DUCT);
  all(CS, U, ['PVC CEMENT, 1 PINT', 'PVC CEMENT, 1 QUART', 'PVC CEMENT, 1 GALLON', 'PVC PRIMER, 1 QUART', 'PVC CLEANER, 1 QUART']);

  /* ---------- EMT ---------- */
  each(CF, FT, '{0}" EMT CONDUIT 10\'', T10);
  each(CF, FT, '{0}" EMT CONDUIT 20\'', T10.slice(3));
  each(CF, U, '{0}" EMT {1} {2}', T10, ['COMPRESSION', 'SET SCREW'], ['COUPLING', 'CONNECTOR', 'CONNECTOR, INSULATED']);
  each(CF, U, '{0}" EMT COMPRESSION {1}, RAINTIGHT', T10, ['COUPLING', 'CONNECTOR']);
  each(CF, U, '{0}" EMT {1}° ELBOWS', T10, ['90', '45']);
  each(CF, U, '{0}" EMT {1} HOLE STRAPS', T10, ['ONE', 'TWO']);
  each(CF, U, '{0}" CONDUIT HANGER W/ BOLT', T10);
  each(CF, U, '{0}" 2-PIECE STRUT CLAMP', T12);

  /* ---------- rigid, IMC and threaded fittings ---------- */
  each(CF, FT, '{0}" {1} CONDUIT 10\'', T12, ['RIGID', 'ALUMINUM RIGID']);
  each(CF, FT, '{0}" IMC CONDUIT 10\'', T10);
  each(CF, U, '{0}" {1} COUPLING', T12, ['RIGID', '3-PIECE']);
  each(CF, U, '{0}" RIGID {1}° ELBOWS', T12, ['90', '45']);
  each(CF, U, '{0}" RIGID 90° ELBOWS, {1}"R', T2UP, ['36', '48']);
  each(CF, FT, '{0}" RIGID CONDUIT 10\', PVC COATED', T12);
  each(CF, U, '{0}" RIGID {1}, PVC COATED', T12, ['COUPLING', '90° ELBOWS']);
  each(CF, U, '{0}" RIGID 90° ELBOWS, {1}"R, PVC COATED', T2UP, ['36', '48']);
  each(CF, U, '{0}" RIGID CLOSE NIPPLE', T12);
  each(CF, U, '{0}" X {1}" RIGID NIPPLE', T6, ['3', '4', '6', '8', '12']);
  each(CF, U, '{0}" X {1}" RIGID NIPPLE', ['2-1/2', '3', '3-1/2', '4'], ['6', '8', '12']);
  each(CF, U, '{0}" CHASE NIPPLE', T10);
  each(CF, U, '{0}" OFFSET NIPPLE', T6);
  each(CF, U, '{0}" RIGID THREADLESS {1}', T10, ['COUPLING', 'CONNECTOR']);
  each(CF, U, '{0}" RIGID {1} HOLE STRAPS', T12, ['ONE', 'TWO']);
  each(CF, U, '{0}" {1}', T12, ['STEEL LOCKNUT', 'PLASTIC BUSHING', 'INSULATED METALLIC BUSHING', 'GROUNDING BUSHING']);
  each(CF, U, '{0}" {1}', T10, ['SEALING LOCKNUT', 'WATERTIGHT HUB', 'CONDUIT BODY COVER W/ GASKET', 'SEALING FITTING']);
  each(CF, U, '{0}" {1} CONDUIT BODY', T10, ['LB', 'LL', 'LR', 'T', 'C']);
  for (const p of STEPS) { add(CF, U, p[0] + '" X ' + p[1] + '" REDUCING BUSHING'); add(CF, U, p[0] + '" X ' + p[1] + '" REDUCING WASHERS'); }
  each(CF, U, '{0}" KNOCKOUT SEAL', T6);
  each(CF, U, '{0}" EXPANSION FITTING', T10);

  /* ---------- flex, liquidtight and cable connectors ---------- */
  each(CF, FT, '{0}" {1} FLEX CONDUIT', FLEX, ['STEEL', 'ALUMINUM', 'LIQUIDTIGHT']);
  each(CF, U, '{0}" FLEX CONNECTOR, {1}', FLEX, ['STRAIGHT', '90°']);
  each(CF, U, '{0}" LIQUIDTIGHT CONNECTOR, {1}', FLEX, ['STRAIGHT', '90°', '45°']);
  each(CF, FT, '{0}" NON-METALLIC LIQUIDTIGHT FLEX CONDUIT', FLEX2);
  each(CF, U, '{0}" NON-METALLIC LIQUIDTIGHT CONNECTOR, {1}', FLEX2, ['STRAIGHT', '90°']);
  each(CF, U, '{0}" MC CONNECTOR', FLEX2);
  all(CF, U, ['3/8" MC CONNECTOR, SNAP-IN', '3/8" MC CONNECTOR, DUPLEX', 'ANTI-SHORT BUSHINGS']);
  each(CF, U, '{0}" CORD GRIP CONNECTOR', T6);

  /* ---------- strut, rod and supports ---------- */
  each(CF, U, 'UNISTRUT {0} - 1-5/8" X 1-5/8", 12 G, {1}\'', ['SOLID', 'SLOTTED'], ['10', '20']);
  each(CF, U, 'UNISTRUT SHALLOW {0} - 1-5/8" X 13/16", 14 G, 10\'', ['SOLID', 'SLOTTED']);
  each(CF, U, 'UNISTRUT BACK-TO-BACK - 1-5/8" X 3-1/4", 12 G, {0}\'', ['10', '20']);
  each(CF, U, 'UNISTRUT SLOTTED - 1-5/8" X 1-5/8", 12 G, 10\', {0}', ['HOT-DIP GALVANIZED', 'STAINLESS', 'ALUMINUM', 'FIBERGLASS']);
  each(CF, U, 'STRUT 90° ANGLE FITTING, {0}-HOLE', ['2', '3', '4']);
  each(CF, U, 'STRUT FLAT PLATE, {0}-HOLE', ['2', '3', '4', '5']);
  each(CF, U, 'STRUT CANTILEVER BRACKET {0}"', ['6', '12', '18', '24', '36']);
  all(CF, U, ['STRUT FLAT TEE PLATE', 'STRUT FLAT CORNER PLATE', 'STRUT 45° ANGLE FITTING', 'STRUT Z FITTING', 'STRUT U FITTING',
    'STRUT POST BASE, SINGLE', 'STRUT POST BASE, DOUBLE', 'STRUT END CAPS', 'STRUT CLOSURE STRIP 10\'', 'STRUT BEAM CLAMP', 'STRUT BEAM CLAMP, U-BOLT TYPE']);
  each(HW, U, 'SPRING NUTS {0}"', ['1/4', '5/16', '3/8', '1/2', '5/8']);
  each(HW, U, 'STRUT TWIST NUTS, {0}', ['1/4"-20', '3/8"-16', '1/2"-13']);
  each(HW, U, 'SQUARE STRUT WASHERS, {0}"', ['1/4', '3/8', '1/2', '5/8']);
  const ROD = ['1/4"-20', '3/8"-16', '1/2"-13', '5/8"-11', '3/4"-10'];
  each(HW, U, '{0} THREADED ROD {1}\'', ROD, ['6', '10', '12']);
  each(HW, U, 'ROD COUPLERS, {0}', ROD);
  each(HW, U, 'BEAM CLAMPS, {0}', ROD.slice(0, 4));
  each(HW, U, 'ROD HANGER ANCHORS FOR {0}, 3/8"', ['CONCRETE', 'STEEL', 'WOOD']);
  each(HW, U, '{0}" U-BOLT W/ NUTS', T10);

  /* ---------- nuts, bolts, screws and anchors ---------- */
  const BOLT = ['1/4', '5/16', '3/8', '1/2', '5/8', '3/4'];
  each(HW, U, '{0}, {1}"', ['FINISHED HEX NUTS', 'SPLIT LOCK WASHERS', 'USS FLAT WASHERS', 'NYLON LOCK NUTS'], BOLT);
  each(HW, U, 'FENDER WASHERS, {0}', ['1/4" X 1-1/4"', '1/4" X 1-1/2"', '3/8" X 1-1/4"', '3/8" X 1-1/2"', '1/2" X 2"']);
  each(HW, U, 'HEX CAP SCREWS, {0} X {1}"', ROD.slice(0, 4), ['3/4', '1', '1-1/4', '1-1/2', '2', '2-1/2', '3']);
  each(HW, U, 'CARRIAGE BOLTS, {0} X {1}"', ['3/8"-16', '1/2"-13'], ['2', '4', '6']);
  each(HW, U, 'DROP-IN ANCHORS, {0}', ROD.slice(0, 4));
  each(HW, U, 'DROP-IN ANCHOR SETTING TOOL, {0}"', ['1/4', '3/8', '1/2']);
  each(HW, U, 'WEDGE ANCHORS, {0}"', ['1/4" X 1-3/4', '1/4" X 2-1/4', '3/8" X 2-1/4', '3/8" X 3', '3/8" X 3-3/4', '1/2" X 2-3/4', '1/2" X 3-3/4',
    '1/2" X 4-1/4', '1/2" X 5-1/2', '5/8" X 3-1/2', '5/8" X 5', '5/8" X 6', '3/4" X 4-1/4', '3/4" X 5-1/2', '3/4" X 7']);
  each(HW, U, 'SLEEVE ANCHORS, {0}"', ['1/4" X 2-1/4', '3/8" X 1-7/8', '3/8" X 3', '1/2" X 3', '1/2" X 4']);
  each(HW, U, 'CONCRETE SCREWS, HEX HEAD, {0}"', ['3/16" X 1-1/4', '3/16" X 1-3/4', '1/4" X 1-1/4', '1/4" X 1-3/4', '1/4" X 2-1/4', '1/4" X 2-3/4', '1/4" X 3-1/4']);
  each(HW, U, 'TOGGLE BOLTS, {0}"', ['1/8" X 3', '3/16" X 3', '1/4" X 4', '3/8" X 4']);
  each(HW, U, 'PLASTIC ANCHORS W/ SCREWS, {0}', ['#8', '#10', '#12']);
  each(HW, U, 'LAG SCREWS, {0}"', ['1/4" X 1-1/2', '1/4" X 2', '1/4" X 3', '3/8" X 2', '3/8" X 3', '3/8" X 4', '1/2" X 3', '1/2" X 4']);
  each(HW, U, 'LAG SHIELDS, {0}"', ['1/4', '3/8', '1/2']);
  each(HW, U, 'SELF-DRILLING SCREWS, HEX HEAD, {0}"', ['#8 X 1/2', '#8 X 3/4', '#10 X 3/4', '#10 X 1', '#12 X 3/4', '#12 X 1', '#12 X 1-1/2', '#14 X 1', '#14 X 1-1/2', '#14 X 2-1/2']);
  each(HW, U, 'SELF-TAPPING SCREWS, WAFER HEAD, {0}"', ['#8 X 1/2', '#8 X 3/4', '#10 X 3/4', '#10 X 1']);
  each(HW, U, 'MACHINE SCREWS, PAN HEAD, {0}"', ['#6-32 X 1/2', '#6-32 X 3/4', '#6-32 X 1', '#6-32 X 1-1/2', '#6-32 X 2', '#8-32 X 1/2', '#8-32 X 3/4', '#8-32 X 1',
    '#8-32 X 1-1/2', '#8-32 X 2', '#10-32 X 1/2', '#10-32 X 3/4', '#10-32 X 1', '1/4"-20 X 1/2', '1/4"-20 X 3/4', '1/4"-20 X 1']);
  each(HW, U, 'DRYWALL SCREWS, #6 X {0}"', ['1-1/4', '1-5/8', '2']);
  each(HW, U, 'DECK SCREWS, {0}"', ['#8 X 1-5/8', '#8 X 2', '#9 X 2-1/2', '#10 X 3', '#10 X 3-1/2']);
  each(HW, U, 'POWDER ACTUATED PINS W/ WASHER, {0}"', ['1/2', '3/4', '1', '1-1/4', '1-1/2']);
  each(HW, U, 'POWDER LOADS, .27 CAL STRIP, {0}', ['GREEN', 'YELLOW', 'RED']);
  each(HW, U, 'EYE BOLTS, {0}', ROD.slice(0, 3));
  all(HW, U, ['GROUND SCREWS, GREEN, #10-32', 'NAILS, 8D COMMON', 'NAILS, 16D COMMON', 'NAILS, 16D DUPLEX', 'AIRCRAFT CABLE 1/8" X 250\'', 'AIRCRAFT CABLE 3/16" X 250\'',
    'WIRE ROPE CLIPS, 1/8"', 'WIRE ROPE CLIPS, 3/16"', 'WIRE ROPE CLIPS, 1/4"', 'JACK CHAIN 100\'']);

  /* ---------- wire and cable ---------- */
  const AWG = ['#14', '#12', '#10', '#8', '#6', '#4', '#3', '#2', '#1', '1/0', '2/0', '3/0', '4/0'];
  const KC = ['250', '300', '350', '400', '500', '600', '750', '1000'].map(k => k + ' KCMIL');
  const SIZES = AWG.concat(KC);
  const COLORS = ['BLACK', 'RED', 'BLUE', 'WHITE', 'GREEN', 'BROWN', 'ORANGE', 'YELLOW', 'GRAY', 'PURPLE'];
  const MV = ['#2', '1/0', '2/0', '4/0', '250 KCMIL', '350 KCMIL', '500 KCMIL', '750 KCMIL', '1000 KCMIL'];
  const KV = ['15KV', '25KV', '35KV'];
  each(WIRE, FT, '{0} THHN COPPER WIRE', SIZES);
  each(WIRE, FT, '{0} THHN COPPER WIRE, {1}', AWG.slice(0, 8), COLORS);
  each(WIRE, FT, '{0} THHN SOLID COPPER WIRE, {1}', AWG.slice(0, 3), COLORS);
  each(WIRE, FT, '{0} XHHW-2 COPPER WIRE', SIZES);
  each(WIRE, FT, '{0} XHHW-2 ALUMINUM WIRE', ['#6', '#4', '#2', '#1', '1/0', '2/0', '3/0', '4/0'].concat(KC));
  each(WIRE, FT, '{0} BARE COPPER', ['#8', '#6', '#4', '#2', '#1', '1/0', '2/0', '3/0', '4/0', '250 KCMIL', '500 KCMIL']);
  each(WIRE, FT, '{0} BARE COPPER, SOLID', ['#10', '#8', '#6', '#4']);
  each(WIRE, FT, '{0} TINNED BARE COPPER', ['#2', '2/0', '4/0']);
  each(WIRE, FT, '{0} MC CABLE', ['14/2', '14/3', '14/4', '12/2', '12/3', '12/4', '10/2', '10/3', '10/4', '8/2', '8/3', '8/4', '6/2', '6/3', '6/4', '4/3', '4/4', '2/3', '2/4']);
  each(WIRE, FT, '{0} NM-B CABLE', ['14/2', '14/3', '12/2', '12/3', '10/2', '10/3', '8/3', '6/3']);
  each(WIRE, FT, '{0} UF-B CABLE', ['14/2', '12/2', '10/2', '10/3']);
  each(WIRE, FT, '{0} SOOW CORD', ['18/3', '16/3', '14/3', '14/4', '12/3', '12/4', '10/3', '10/4', '10/5', '8/3', '8/4', '6/3', '6/4', '4/4', '2/4']);
  each(WIRE, FT, '{0} 4/C TYPE W CABLE', ['#8', '#6', '#4', '#2', '1/0', '2/0', '4/0']);
  each(WIRE, FT, '{0} DLO CABLE', ['2/0', '4/0', '262 KCMIL', '313 KCMIL', '373 KCMIL', '444 KCMIL', '535 KCMIL', '646 KCMIL', '777 KCMIL']);
  each(WIRE, FT, '{0}/C {1} TRAY CABLE', ['3', '4'], ['#14', '#12', '#10', '#8', '#6', '#4', '#2']);
  each(WIRE, FT, '{0}/C #14 CONTROL TRAY CABLE', ['2', '3', '4', '5', '7', '9', '12', '19', '25', '37']);
  each(WIRE, FT, '{0} PAIR #16 SHIELDED INSTRUMENT CABLE', ['1', '2', '4', '8', '12']);
  each(WIRE, FT, '{0} {1} MV-105 CABLE', MV, ['5KV'].concat(KV));
  each(WIRE, FT, '{0} SER ALUMINUM CABLE', ['2-2-2-4', '1/0-1/0-1/0-2', '2/0-2/0-2/0-1', '4/0-4/0-4/0-2/0']);
  all(WIRE, FT, ['CAT5E CABLE, CMR', 'CAT6 CABLE, CMR', 'CAT6 CABLE, CMP', 'CAT6A CABLE, CMP', '22/2 SHIELDED CABLE, CMP', '22/4 SHIELDED CABLE, CMP',
    '18/2 SHIELDED CABLE, CMP', '18/4 SHIELDED CABLE, CMP', '16/2 SHIELDED CABLE, CMP', '18/2 THERMOSTAT CABLE', '18/5 THERMOSTAT CABLE', '18/8 THERMOSTAT CABLE',
    '18/2 FPLP FIRE ALARM CABLE', '16/2 FPLP FIRE ALARM CABLE', '14/2 FPLP FIRE ALARM CABLE', 'RG6 COAX CABLE',
    '6-STRAND SINGLE-MODE FIBER CABLE', '12-STRAND SINGLE-MODE FIBER CABLE', '24-STRAND SINGLE-MODE FIBER CABLE']);

  /* ---------- lugs, splices and terminations ---------- */
  const LUG = ['#8', '#6', '#4', '#2', '#1', '1/0', '2/0', '3/0', '4/0'].concat(KC);
  const RANGES = ['#14 TO #4', '#14 TO 2/0', '#6 TO 250 KCMIL', '#6 TO 350 KCMIL', '#4 TO 500 KCMIL', '1/0 TO 750 KCMIL'];
  const SHRINK = ['#8 TO #2', '#2 TO 4/0', '250 TO 500 KCMIL', '500 TO 1000 KCMIL'];
  each(CS, U, '{0} {1}', LUG, ['2-HOLE COMPRESSION LUG', '1-HOLE COMPRESSION LUG', 'COMPRESSION SPLICE']);
  each(CS, U, '{0} {1}', LUG.slice(5), ['2-HOLE LONG BARREL COMPRESSION LUG', 'ALUMINUM 2-HOLE COMPRESSION LUG']);
  each(CS, U, 'MECHANICAL LUG, {0}', RANGES.concat(['#2 TO 600 KCMIL', '300 TO 1000 KCMIL']));
  each(CS, U, 'COMPRESSION C-TAP, {0}', ['#6 TO #6', '#4 TO #4', '#2 TO #2', '1/0 TO 1/0', '2/0 TO 2/0', '4/0 TO 2/0', '4/0 TO 4/0', '250 TO 250 KCMIL', '500 KCMIL TO 4/0']);
  each(CS, U, 'SPLIT BOLT, {0}', ['#8', '#6', '#4', '#2', '1/0', '2/0', '4/0', '250 KCMIL', '350 KCMIL', '500 KCMIL']);
  each(CS, U, 'INSULATED MULTI-TAP CONNECTOR, {0}, {1}-PORT', RANGES, ['2', '3', '4', '6']);
  each(CS, U, 'WIRE NUTS, {0}', ['GRAY', 'BLUE', 'ORANGE', 'YELLOW', 'TAN', 'RED']);
  each(CS, U, 'PUSH-IN WIRE CONNECTORS, {0}-PORT', ['2', '3', '4', '6', '8']);
  each(CS, U, 'LEVER WIRE CONNECTORS, {0}-PORT', ['2', '3', '5']);
  each(CS, U, 'INSULATED {0}, {1}', ['RING TERMINALS', 'FORK TERMINALS', 'BUTT SPLICES', 'QUICK DISCONNECTS'], ['22-18 AWG', '16-14 AWG', '12-10 AWG']);
  each(CS, U, 'WIRE FERRULES, {0}', ['#18', '#16', '#14', '#12', '#10']);
  each(CS, U, '{0}, {1}', ['HEAT SHRINK TUBING', 'COLD SHRINK TUBE', 'HEAT SHRINK END CAP'], SHRINK);
  each(CS, U, '{0} {1} LOADBREAK ELBOW 200A', ['#2', '1/0', '2/0', '4/0'], KV);
  each(CS, U, '{0} {1} DEADBREAK ELBOW 600A', MV.slice(3), KV);
  each(CS, U, '{0} {1} COLD SHRINK {2}', MV, KV, ['TERMINATION', 'SPLICE']);
  each(CS, U, '{0} {1}', KV, ['ELBOW ARRESTER', 'INSULATING CAP 200A', 'INSULATING CAP 600A', 'BUSHING INSERT 200A', 'FEED-THRU INSERT 200A', 'STANDOFF BUSHING 200A',
    'LOADBREAK JUNCTION, 2-WAY', 'LOADBREAK JUNCTION, 3-WAY', 'LOADBREAK JUNCTION, 4-WAY']);

  /* ---------- grounding ---------- */
  each(CS, U, '{0} COPPER BONDED GROUND ROD', ['5/8" X 8\'', '5/8" X 10\'', '3/4" X 8\'', '3/4" X 10\'']);
  each(CS, U, '{0}" GROUND ROD {1}', ['5/8', '3/4'], ['CLAMP', 'COUPLING', 'DRIVING STUD']);
  each(CS, U, 'EXOTHERMIC WELD SHOT #{0}', ['32', '45', '65', '90', '115', '150', '200', '250']);
  each(CS, U, 'EXOTHERMIC WELD MOLD, {0}', ['4/0 CABLE TO 3/4" GROUND ROD', '4/0 CABLE TO 5/8" GROUND ROD', '2/0 CABLE TO 5/8" GROUND ROD', '4/0 TO 4/0 CABLE TEE',
    '4/0 TO 4/0 CABLE CROSS', '4/0 CABLE TO STEEL', '2/0 CABLE TO STEEL', '4/0 CABLE TO REBAR']);
  each(CS, U, 'GROUND BAR 1/4" X 4" X {0}"', ['12', '20', '24']);
  each(CS, U, 'PIPE GROUND CLAMP, {0}', ['1/2" TO 1"', '1-1/4" TO 2"', '2-1/2" TO 4"']);
  each(CS, U, 'LAY-IN GROUND LUG, {0}', ['#14 TO #4', '#6 TO 250 KCMIL']);
  each(CS, U, 'BRAIDED BONDING JUMPER {0}"', ['12', '24', '36']);
  all(CS, U, ['EXOTHERMIC MOLD HANDLE CLAMP', 'EXOTHERMIC FLINT IGNITER', 'GROUND BAR INSULATORS', 'REBAR GROUND CLAMP', 'COMPRESSION GROUND GRID CONNECTOR, 4/0 TO 4/0',
    'COMPRESSION GROUND GRID CONNECTOR, 4/0 TO 2/0', 'GROUND ENHANCEMENT MATERIAL, 25 LB', 'GROUND TEST WELL']);

  /* ---------- boxes, covers and enclosures ---------- */
  each(CS, U, '{0}" SQUARE BOX {1}" DEEP, {2} KO', ['4', '4-11/16'], ['1-1/2', '2-1/8'], ['1/2" & 3/4"', '3/4" & 1"']);
  each(CS, U, '{0}" SQUARE {1}', ['4', '4-11/16'], ['BLANK COVER', 'EXTENSION RING']);
  each(CS, U, '4" SQUARE PLASTER RING, {0} {1}"', ['1-GANG', '2-GANG'], ['1/2', '5/8', '3/4', '1', '1-1/4']);
  each(CS, U, '4-11/16" SQUARE PLASTER RING, {0} 5/8"', ['1-GANG', '2-GANG']);
  each(CS, U, '4" SQUARE INDUSTRIAL COVER, {0}', ['DUPLEX', 'GFCI', 'TOGGLE', 'TOGGLE + DUPLEX', '2 DUPLEX', '2 TOGGLE', '30A TWIST-LOCK']);
  each(CS, U, '4" OCTAGON BOX {0}" DEEP', ['1-1/2', '2-1/8']);
  each(CS, U, 'HANDY BOX COVER, {0}', ['BLANK', 'DUPLEX', 'TOGGLE']);
  each(CS, U, 'MASONRY BOX {0}-GANG', ['1', '2', '3']);
  each(CS, U, 'WEATHERPROOF BOX {0}', ['1-GANG, 3 X 1/2" HUBS', '1-GANG, 3 X 3/4" HUBS', '1-GANG, 5 X 1/2" HUBS', '1-GANG, 5 X 3/4" HUBS', '2-GANG, 3 X 3/4" HUBS',
    '2-GANG, 5 X 3/4" HUBS', '2-GANG, 5 X 1" HUBS', 'ROUND, 5 X 1/2" HUBS']);
  each(CS, U, 'WEATHERPROOF COVER 1-GANG, {0}', ['BLANK', 'DUPLEX', 'GFCI', 'TOGGLE', 'IN-USE']);
  each(CS, U, 'WEATHERPROOF COVER 2-GANG, {0}', ['BLANK', 'IN-USE']);
  each(CS, U, '{0} BOX 1-GANG, {1}" HUBS', ['FS', 'FD'], ['1/2', '3/4', '1']);
  const JB = ['6" X 6" X 4"', '8" X 8" X 4"', '8" X 8" X 6"', '10" X 10" X 4"', '10" X 10" X 6"', '12" X 12" X 4"', '12" X 12" X 6"', '12" X 12" X 8"',
    '16" X 16" X 6"', '18" X 18" X 6"', '24" X 24" X 6"', '24" X 24" X 8"', '24" X 24" X 12"', '36" X 36" X 12"'];
  each(CS, U, '{0} JUNCTION BOX, {1}', JB, ['NEMA 1', 'NEMA 3R']);
  each(CS, U, '{0} JUNCTION BOX, NEMA 4X', JB.slice(0, 7));
  each(CS, U, '{0} WIREWAY {1}\', {2}', ['4" X 4"', '6" X 6"', '8" X 8"'], ['2', '3', '4', '5', '10'], ['NEMA 1', 'NEMA 3R']);
  each(CS, U, '{0} WIREWAY {1}', ['4" X 4"', '6" X 6"', '8" X 8"'], ['END CAP', 'COUPLING', '90° ELBOW', 'TEE']);
  each(CS, U, 'POLYMER CONCRETE HANDHOLE {0} W/ COVER', ['11" X 18" X 12"', '13" X 24" X 18"', '17" X 30" X 18"', '17" X 30" X 24"', '24" X 36" X 24"',
    '24" X 36" X 36"', '30" X 48" X 36"', '36" X 60" X 36"']);
  all(CS, U, ['4" OCTAGON BLANK COVER', 'HANDY BOX 1-7/8" DEEP', 'SQUARE BOX MOUNTING BRACKET, STUD', 'BOX SUPPORT BRACKET, BETWEEN STUDS']);

  /* ---------- devices, plugs and plates ---------- */
  const FACE = ['WHITE', 'IVORY', 'GRAY'];
  each(CS, U, '{0} RECEPTACLE {1} 125V {2}', ['DUPLEX', 'GFCI'], ['15A', '20A'], FACE);
  each(CS, U, 'TOGGLE SWITCH {0} 20A {1}', ['SINGLE POLE', 'DOUBLE POLE', '3-WAY', '4-WAY'], FACE);
  each(CS, U, '{0} WALLPLATE {1} {2}', ['DUPLEX RECEPTACLE', 'TOGGLE SWITCH', 'DECORATOR', 'BLANK'], ['1-GANG', '2-GANG'], ['WHITE', 'IVORY', 'STAINLESS']);
  each(CS, U, '{0} TWIST-LOCK {1}', ['L5-20', 'L5-30', 'L6-20', 'L6-30', 'L14-30', 'L15-30', 'L21-20', 'L21-30', 'L22-20', 'L22-30'], ['RECEPTACLE', 'PLUG', 'CONNECTOR']);
  each(CS, U, '50A 250V 3P4W TWIST-LOCK {0}', ['RECEPTACLE', 'PLUG', 'CONNECTOR']);
  each(CS, U, '{0} 480V 3P4W PIN & SLEEVE {1}', ['30A', '60A', '100A'], ['RECEPTACLE', 'PLUG', 'CONNECTOR']);
  each(CS, U, 'SINGLE RECEPTACLE {0}', ['20A 125V', '30A 125V', '30A 250V', '50A 250V']);
  each(CS, U, 'STRAIGHT BLADE {0}', ['PLUG 15A 125V', 'PLUG 20A 125V', 'CONNECTOR 15A 125V', 'CONNECTOR 20A 125V']);
  all(CS, U, ['GFCI RECEPTACLE 20A 125V WEATHER RESISTANT WHITE', 'DUPLEX RECEPTACLE 20A 125V TAMPER RESISTANT WHITE', 'DUPLEX RECEPTACLE 20A 125V ISOLATED GROUND ORANGE',
    'DECORATOR SWITCH SINGLE POLE 20A WHITE', 'DECORATOR SWITCH 3-WAY 20A WHITE', 'OCCUPANCY SENSOR WALL SWITCH WHITE', 'OCCUPANCY SENSOR, CEILING', 'DIMMER SWITCH 0-10V WHITE',
    'PHOTOCELL 120-277V', 'MOTOR RATED SWITCH 30A 2P', 'MOTOR RATED SWITCH 30A 3P', 'LIGHTING CONTACTOR 30A 4P']);

  /* ---------- disconnects, fuses and breakers ---------- */
  const FUSE = ['15', '20', '25', '30', '35', '40', '45', '50', '60', '70', '80', '90', '100', '110', '125', '150', '175', '200', '225', '250', '300', '350', '400', '450', '500', '600'];
  each(CS, U, '{0}A 3P 600V {1} DISCONNECT, {2}', ['30', '60', '100', '200', '400', '600', '800'], ['FUSED', 'NON-FUSED'], ['NEMA 1', 'NEMA 3R']);
  each(CS, U, '{0}A {1} 240V {2} DISCONNECT, {3}', ['30', '60', '100', '200'], ['2P', '3P'], ['FUSED', 'NON-FUSED'], ['NEMA 1', 'NEMA 3R']);
  each(CS, U, '{0}A CLASS {1} TIME-DELAY FUSES, 600V', FUSE, ['RK5', 'J']);
  each(CS, U, '{0}A CLASS RK5 TIME-DELAY FUSES, 250V', FUSE);
  each(CS, U, '{0}A CLASS L FUSES', ['800', '1000', '1200', '1600', '2000', '2500', '3000', '4000']);
  each(CS, U, '{0}A CLASS CC FUSES', ['1', '2', '3', '5', '10', '15', '20', '30']);
  each(CS, U, 'FUSE REDUCERS, {0}', ['60A TO 30A', '100A TO 60A', '200A TO 100A']);
  each(CS, U, '{0}A 1P {1} BREAKER', ['15', '20', '30'], ['BOLT-ON', 'PLUG-IN']);
  each(CS, U, '{0}A {1} {2} BREAKER', ['15', '20', '30', '40', '50', '60', '70', '100'], ['2P', '3P'], ['BOLT-ON', 'PLUG-IN']);
  each(CS, U, 'NEMA SIZE {0} {1}, 480V 3P', ['0', '1', '2', '3', '4'], ['MOTOR STARTER', 'COMBINATION STARTER/DISCONNECT']);
  each(CS, U, '{0} KVA TRANSFORMER, 480V TO 208Y/120V', ['15', '30', '45', '75', '112.5']);
  all(CS, U, ['SPIDER BOX 50A', 'TEMPORARY POWER CORD 50A, 50\'', 'TEMPORARY POWER CORD 50A, 100\'', 'EXTENSION CORD 12/3, 50\'', 'EXTENSION CORD 12/3, 100\'',
    'EXTENSION CORD 10/3, 50\'', 'EXTENSION CORD 10/3, 100\'', 'INLINE GFCI CORD 20A', '3-WAY CORD SPLITTER']);

  /* ---------- cable tray ---------- */
  const TW = ['6', '9', '12', '18', '24', '30', '36'], TD = ['4', '6'];
  each(TRAY, U, '{0}" X {1}" ALUMINUM LADDER TRAY {2}\'', TW, TD, ['12', '24']);
  each(TRAY, U, '{0}" X {1}" TRAY {2}', TW, TD, ['90° HORIZONTAL ELBOW', '45° HORIZONTAL ELBOW', '90° VERTICAL OUTSIDE ELBOW', '90° VERTICAL INSIDE ELBOW',
    'HORIZONTAL TEE', 'HORIZONTAL CROSS']);
  each(TRAY, U, '{0}" X {1}" TRAY {2}, {3}"R', TW, TD, ['90° HORIZONTAL ELBOW', '90° VERTICAL OUTSIDE ELBOW', '90° VERTICAL INSIDE ELBOW'], ['12', '24', '36']);
  each(TRAY, U, '{0}" TRAY {1}', TW, ['WATERFALL', 'BLIND END', 'COVER 12\'', 'TRAPEZE HANGER KIT', 'WALL BRACKET']);
  each(TRAY, U, '{0}" TRAY {1}', TD, ['SPLICE PLATES', 'EXPANSION SPLICE PLATES', 'VERTICAL ADJUSTABLE SPLICE PLATES', 'HORIZONTAL ADJUSTABLE SPLICE PLATES', 'BARRIER STRIP 12\'']);
  each(TRAY, U, 'CABLE TRAY COVER CLAMPS, {0}"', TD);
  each(TRAY, U, 'TRAY CONDUIT ADAPTER CLAMP, {0}"', ['3/4', '1', '1-1/4', '1-1/2', '2']);
  each(TRAY, U, '{0}" X {1}" WIRE BASKET TRAY 10\'', ['4', '6', '8', '12', '18', '24'], ['2', '4']);
  each(TRAY, U, '{0}" BASKET TRAY {1}', ['4', '6', '8', '12', '18', '24'], ['CENTER HANGER', 'WALL BRACKET']);
  each(TRAY, U, 'FIRE RATED CABLE PATHWAY, {0}"', ['2', '4']);
  all(TRAY, U, ['CABLE TRAY HOLD-DOWN CLAMPS', 'TRAY GROUNDING CLAMP', 'TRAY BONDING JUMPER', 'BASKET TRAY SPLICE KIT', 'BASKET TRAY SPLICE WASHERS', 'BASKET TRAY WATERFALL']);
  each(CS, U, 'J-HOOKS {0}"', ['3/4', '1-5/16', '2', '4']);
  each(CS, U, 'BRIDLE RINGS {0}"', ['1-1/4', '2', '4']);
  each(CS, U, 'FIRESTOP COLLAR {0}"', ['2', '3', '4', '6']);
  all(CS, U, ['FIRESTOP SEALANT, 10 OZ TUBE', 'FIRESTOP SEALANT, 5 GALLON', 'FIRESTOP PUTTY PADS', 'FIRESTOP PUTTY STICK', 'FIRESTOP PILLOWS', 'FIRESTOP WRAP STRIP', 'MINERAL WOOL']);

  /* ---------- lighting ---------- */
  all(LT, U, ['LED TEMPORARY STRING LIGHT 100\'', 'LED WORK LIGHT', 'LED HIGH BAY', 'LED EXIT SIGN, RED', 'LED EXIT SIGN, GREEN', 'LED EXIT SIGN W/ EMERGENCY HEADS',
    'LED EMERGENCY LIGHT, 2-HEAD', '4\' LED STRIP', '8\' LED STRIP', '4\' LED WRAP', '2X4 LED TROFFER', '2X2 LED TROFFER', '4\' LED VAPOR TIGHT', '8\' LED VAPOR TIGHT',
    'LED WALL PACK', 'LED FLOOD LIGHT', 'LED CANOPY LIGHT', '4" LED DOWNLIGHT', '6" LED DOWNLIGHT', '4\' LED T8 LAMP', 'A19 LED LAMP', 'FIXTURE WHIP 3/8" X 6\', 12/2',
    'FIXTURE WHIP 3/8" X 6\', 12/3', 'FIXTURE HANGING CHAIN', 'FIXTURE V-HOOKS', 'FIXTURE S-HOOKS', 'AIRCRAFT CABLE HANGING KIT 10\'', 'T-BAR BOX HANGER', 'T-BAR CLIPS']);

  /* ---------- tape, lubricant and other supplies ---------- */
  each(CS, U, 'VINYL ELECTRICAL TAPE 3/4" X 66\', {0}', COLORS);
  each(CS, U, '{0} AEROSOL MARKING PAINT', ['ORANGE', 'PINK', 'RED', 'BLUE', 'WHITE', 'GREEN', 'YELLOW']);
  each(CS, U, 'FLAGGING TAPE, {0}', ['ORANGE', 'PINK', 'RED', 'BLUE']);
  each(CS, U, 'PIN FLAGS, {0}', ['ORANGE', 'PINK', 'RED', 'BLUE']);
  each(CS, U, 'CABLE TIES, {0}" {1}', ['8', '11', '14', '24', '36'], ['BLACK', 'NATURAL']);
  each(CS, U, 'WIRE PULLING LUBRICANT, {0}', ['1 QUART', '1 GALLON', '5 GALLON']);
  each(CS, U, 'MULE TAPE {0} LB X 3000\'', ['1250', '1800', '2500']);
  each(CS, U, 'PULL ROPE {0}" X 600\'', ['3/8', '1/2', '9/16', '3/4']);
  each(CS, U, 'FISH TAPE {0}\'', ['100', '200', '240']);
  each(CS, U, '{0}" CONDUIT {1}', DUCT, ['PISTON', 'MANDREL', 'BRUSH']);
  each(CS, U, 'WIRE MESH PULLING GRIP, {0}', ['#2 TO 2/0', '3/0 TO 350 KCMIL', '400 TO 750 KCMIL', '750 TO 1000 KCMIL']);
  each(CS, U, 'LABEL TAPE {0}", BLACK ON WHITE', ['1/2', '3/4', '1']);
  each(CS, U, 'WIRE MARKER BOOK, {0}', ['0 TO 9', '1 TO 45', 'A TO Z']);
  each(CS, U, 'DUCT SEAL, {0} LB', ['1', '5']);
  all(CS, U, ['RUBBER SPLICING TAPE 3/4" X 30\'', 'RUBBER MASTIC TAPE 2" X 10\'', 'VARNISHED CAMBRIC TAPE 3/4"', 'FRICTION TAPE 3/4"', 'ARC PROOFING TAPE', 'DUCT TAPE',
    'BLUE PAINTERS TAPE', 'PIPE WRAP TAPE 2" X 100\', 10 MIL', 'CORROSION PROTECTION TAPE 2"', 'UNDERGROUND WARNING TAPE 6" X 1000\', RED', 'DETECTABLE WARNING TAPE 3" X 1000\', RED',
    'CAUTION TAPE 1000\', YELLOW', 'DANGER TAPE 1000\', RED', 'PULL STRING 6500\'', 'PULLING SWIVEL', 'OXIDE INHIBITOR, 8 OZ', 'CUTTING OIL, 1 QUART', 'CUTTING OIL, 1 GALLON',
    'COLD GALVANIZING SPRAY', 'GRAY SPRAY PAINT', 'SILICONE SEALANT, CLEAR', 'SILICONE SEALANT, GRAY', 'DUCT SEALANT FOAM KIT', 'CONTACT CLEANER', 'PENETRATING OIL',
    'HAND CLEANER', 'COTTON RAGS', 'ABSORBENT PADS', 'SPILL KIT', 'TRASH BAGS 42 GALLON', 'DRUM LINERS 55 GALLON', 'PERMANENT MARKERS, BLACK', 'PAINT MARKERS, WHITE',
    'PAINT MARKERS, YELLOW', 'LUMBER CRAYONS', 'ARC FLASH LABELS', 'VOLTAGE MARKERS, 480V', 'VOLTAGE MARKERS, 208V', 'LOCKOUT TAGS', 'LOCKOUT PADLOCKS', 'BREAKER LOCKOUTS',
    'DANGER TAGS', '16 GA TIE WIRE', 'REBAR TIE WIRE']);

  /* ---------- blades, bits and abrasives ---------- */
  each(CS, U, 'RECIPROCATING SAW BLADE {0}', ['6" 14 TPI METAL', '6" 18 TPI METAL', '9" 14 TPI METAL', '9" 18 TPI METAL', '12" 18 TPI METAL', '9" 6 TPI WOOD', '12" 5 TPI WOOD W/ NAILS']);
  each(CS, U, 'PORTABLE BAND SAW BLADE 44-7/8", {0} TPI', ['10/14', '14/18', '18', '24']);
  each(CS, U, 'HACKSAW BLADE 12", {0} TPI', ['18', '24', '32']);
  each(CS, U, 'CUT-OFF WHEEL {0}', ['4-1/2" X .045" X 7/8"', '6" X .045" X 7/8"', '14" CHOP SAW']);
  each(CS, U, 'FLAP DISC 4-1/2", {0} GRIT', ['40', '60', '80']);
  each(CS, U, 'STEP BIT {0}', ['1/8" TO 1/2"', '1/4" TO 7/8"', '7/8" TO 1-1/8"', '3/16" TO 1-3/8"']);
  each(CS, U, 'HOLE SAW {0}"', ['7/8', '1-1/8', '1-3/8', '1-3/4', '2', '2-1/2', '3', '3-5/8', '4-1/8', '4-1/2']);
  each(CS, U, 'KNOCKOUT PUNCH {0}"', T10);
  each(CS, U, 'TWIST DRILL BIT {0}"', ['1/8', '3/16', '1/4', '5/16', '3/8', '1/2']);
  each(CS, U, 'SDS PLUS BIT {0}" X 6"', ['3/16', '1/4', '5/16', '3/8', '1/2', '5/8']);
  each(CS, U, 'SDS MAX BIT {0}"', ['1/2', '5/8', '3/4', '1']);
  each(CS, U, 'NUT DRIVER BIT {0}"', ['1/4', '5/16', '3/8']);
  all(CS, U, ['GRINDING WHEEL 4-1/2"', 'WIRE CUP BRUSH', 'HOLE SAW ARBOR', 'KNOCKOUT PUNCH SET 1/2" TO 2"', '#2 PHILLIPS BIT', '#2 SQUARE BIT', 'T25 TORX BIT',
    'CONDUIT REAMER', 'UTILITY KNIFE BLADES']);

  /* ---------- safety and site ---------- */
  each(CS, U, 'CUT RESISTANT GLOVES, {0}', ['M', 'L', 'XL']);
  each(CS, U, 'SAFETY VEST, CLASS 2, {0}', ['M', 'L', 'XL', '2XL']);
  each(CS, U, 'FIRE EXTINGUISHER, {0} LB ABC', ['10', '20']);
  each(CS, U, 'REBAR {0} X 20\'', ['#3', '#4', '#5']);
  each(CS, U, '{0} LUMBER', ['2X4X8', '2X4X10', '2X4X12', '2X6X8', '2X6X12', '4X4X8', '4X4X12']);
  each(CS, U, 'PLYWOOD {0}" X 4\' X 8\'', ['1/2', '3/4']);
  each(CS, U, 'CONCRETE MIX, {0} LB', ['60', '80']);
  all(CS, U, ['SAFETY GLASSES, CLEAR', 'SAFETY GLASSES, TINTED', 'LEATHER GLOVES', 'NITRILE GLOVES', 'HARD HAT', 'EAR PLUGS', 'DUST MASKS, N95', 'FACE SHIELD', 'KNEE PADS',
    'FIRST AID KIT', 'SAFETY CONES 28"', 'SAFETY FENCE, ORANGE 4\' X 100\'', 'T POST', 'T POST CAP', 'REBAR CAPS', 'REBAR CHAIRS', 'NON-SHRINK GROUT, 50 LB',
    'CONCRETE DYE, RED', 'SAND BAGS', 'WOODEN STAKES 2X2X36"', 'POLY SHEETING 6 MIL, 20\' X 100\'', 'SILT FENCE 100\'']);

  window.MM_COMMON = out;
})();
