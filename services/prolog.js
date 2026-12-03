const path = require('path');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const PROLOG_SCRIPT = path.join(ROOT, 'prolog', 'integracion_web.pl');
const BDC_FILE = path.join(ROOT, 'prolog', 'bdc.pl');
const SWIPL = process.env.SWIPL_PATH || (process.platform === 'win32' ? 'swipl.exe' : 'swipl');

function runProlog(args) {
    return new Promise((resolve, reject) => {
        const child = spawn(SWIPL, ['-q', '-s', PROLOG_SCRIPT, '-g', 'main', '-t', 'halt', '--', ...args], {
            windowsHide: true
        });
        let stdout = '';
        let stderr = '';
        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', chunk => stdout += chunk);
        child.stderr.on('data', chunk => stderr += chunk);
        child.on('error', error => {
            if (error.code === 'ENOENT') {
                reject(new Error('No se encontró SWI-Prolog. Instálalo y verifica que swipl esté en el PATH.'));
            } else reject(error);
        });
        child.on('close', code => {
            if (code !== 0) reject(new Error(stderr.trim() || `Prolog terminó con código ${code}.`));
            else resolve(stdout.trim());
        });
    });
}

let cola = Promise.resolve();
function serializar(fn) { const tarea = cola.then(fn); cola = tarea.catch(() => {}); return tarea; }
module.exports = { runProlog, serializar, BDC_FILE };
