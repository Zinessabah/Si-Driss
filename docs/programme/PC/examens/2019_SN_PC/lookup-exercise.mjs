import fs from 'fs';
import path from 'path';

const dir = import.meta.dirname;
const numero = Number(process.argv[2] || 2);
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'examen.json'), 'utf-8'));
const ex = manifest.exercices.find((e) => e.numero === numero);

if (!ex) {
  console.error(`Exercice ${numero} absent du manifeste.`);
  process.exit(1);
}

const text = fs.readFileSync(path.join(dir, ex.fichier), 'utf-8');
const body = text.split(/^---$/m).slice(2).join('---').trim();

console.log(JSON.stringify({
  examen: manifest.id,
  exercice: ex.numero,
  titre: ex.titre,
  pages: ex.pages,
  points: ex.points,
  figures: ex.figures,
  fichier: ex.fichier,
  longueur: body.length,
}, null, 2));
console.log('\n--- extrait ---\n' + body.slice(0, 400));
