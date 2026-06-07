const solc = require('solc');
const fs   = require('fs');
const path = require('path');

console.log('⚙️  Compiling Escrow.sol...');

const src = fs.readFileSync(path.join(__dirname, '../contracts/Escrow.sol'), 'utf8');

const input = {
  language: 'Solidity',
  sources: { 'Escrow.sol': { content: src } },
  settings: {
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
    optimizer: { enabled: true, runs: 200 },
  },
};

const out = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (out.errors || []).filter(e => e.severity === 'error');
if (errors.length) {
  console.error('Errors:', errors.map(e => e.formattedMessage).join('\n'));
  process.exit(1);
}
(out.errors || []).filter(e => e.severity === 'warning').forEach(w => console.warn('⚠', w.message));

const contract  = out.contracts['Escrow.sol']['Escrow'];
const abi       = JSON.stringify(contract.abi, null, 2);
const bytecode  = `0x${contract.evm.bytecode.object}`;

const ts = `// AUTO-GENERATED — run: npm run compile
/* eslint-disable */
export const ESCROW_ABI = ${abi} as const;
export const ESCROW_BYTECODE = '${bytecode}' as \`0x\${string}\`;
`;

fs.mkdirSync(path.join(__dirname, '../lib/contracts'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../lib/contracts/Escrow.ts'), ts);
console.log('✅ Compiled → lib/contracts/Escrow.ts');
console.log('   Functions:', contract.abi.filter(f => f.type === 'function').map(f => f.name).join(', '));
