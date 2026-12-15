"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const makefun_game_ts_1 = require("./vendor/makefun-game.ts");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const node_url_1 = require("node:url");
const __filename = (0, node_url_1.fileURLToPath)(import.meta.url);
const __dirname = (0, node_path_1.dirname)(__filename);
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || (0, node_path_1.resolve)(__dirname, 'out');
(0, node_fs_1.mkdirSync)(outputDir, { recursive: true });
// Copy game/ and screenshots/ to output directory
(0, node_fs_1.cpSync)((0, node_path_1.resolve)(__dirname, 'game'), (0, node_path_1.resolve)(outputDir, 'game'), { recursive: true });
if ((0, node_fs_1.existsSync)((0, node_path_1.resolve)(__dirname, 'screenshots'))) {
    (0, node_fs_1.cpSync)((0, node_path_1.resolve)(__dirname, 'screenshots'), (0, node_path_1.resolve)(outputDir, 'screenshots'), { recursive: true });
}
try {
    await (0, makefun_game_ts_1.buildDossier)({
        rootDir: __dirname,
        outputDir
    });
    console.log('Dossier built successfully.');
}
catch (err) {
    console.error('Refusal / error building dossier:', err?.message || err);
    if (err?.refusalReport) {
        console.error(JSON.stringify(err.refusalReport, null, 2));
    }
}
