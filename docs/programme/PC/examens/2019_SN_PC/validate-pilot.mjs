import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const dir = import.meta.dirname;
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'examen.json'), 'utf-8'));
const errors = [];

function pdfPages(pdf) {
  const info = execFileSync('pdfinfo', [pdf], { encoding: 'utf-8' });
  return Number(/^Pages:\s+(\d+)/m.exec(info)?.[1] || 0);
}

if (pdfPages(path.join(dir, manifest.pdf)) !== manifest.pages) {
  errors.push(`PDF ${manifest.pdf} : pages différentes de ${manifest.pages}`);
}

const attended = {
  1: ['Électrolyse', 'conductivité', 'pK'],
  2: ['N=20 Hz', 't_{1/2} = 3,8', 'a_0', 'Radon'],
  3: ['E = 10', 'C = 10', '12\\text{ ms}'],
  4: ['V_C', 'g = 10', 'x_G'],
};

for (const ex of manifest.exercices) {
  const file = path.join(dir, ex.fichier);
  if (!fs.existsSync(file)) {
    errors.push(`absent : ${ex.fichier}`);
    continue;
  }
  const text = fs.readFileSync(file, 'utf-8');
  if (!text.startsWith('---')) errors.push(`${ex.fichier} : front matter absent`);
  if (!new RegExp(`exercice: ${ex.numero}\\b`).test(text)) errors.push(`${ex.fichier} : numéro incohérent`);
  if (/^--\s*\d+\s+of\s+\d+\s*--$/m.test(text)) errors.push(`${ex.fichier} : marqueurs de page résiduels`);
  if (text.length < 500) errors.push(`${ex.fichier} : contenu trop court (${text.length})`);
  for (const needle of attended[ex.numero] || []) {
    if (!text.includes(needle)) errors.push(`${ex.fichier} : valeur absente « ${needle} »`);
  }
  console.log(`${ex.fichier}: ${text.length} car., ${ex.figures} figure(s), pages ${ex.pages.join(',')}`);
}

if (errors.length) {
  console.error('\nERREURS:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log('\nPilote valide.');
