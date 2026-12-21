import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRevisionNoteMarkdown,
  deriveNoteTitle,
  getChapterTitle,
} from './revisionNotes';

test('deriveNoteTitle : première ligne utile, sans Markdown, tronquée à 70 caractères', () => {
  assert.equal(deriveNoteTitle('# Dipôle RC\n\nContenu de la note'), 'Dipôle RC');
  assert.equal(deriveNoteTitle('\n\n**La loi d’Ohm** et sa démonstration.'), 'La loi d’Ohm et sa démonstration.');
  assert.equal(deriveNoteTitle('$$u_C(t) = E(1 - e^{-t/\\tau})$$\nExplication du régime transitoire'), '$$u_C(t) = E(1 - e^{-t/\\tau})$$');
  const long = 'Une phrase très longue qui dépasse largement la limite de soixante-dix caractères pour le titre de la note.';
  const title = deriveNoteTitle(long);
  assert.ok(title.length <= 70);
  assert.ok(title.endsWith('…'));
  assert.match(deriveNoteTitle('   ', new Date('2026-12-21T10:00:00Z')), /^Note du /);
});

test('getChapterTitle : retrouve le titre depuis l’identifiant de chapitre', () => {
  assert.ok(getChapterTitle('dipole-rc'));
  assert.equal(getChapterTitle('chapitre-inexistant'), null);
  assert.equal(getChapterTitle(null), null);
});

test('buildRevisionNoteMarkdown : contient titre, chapitre, contenu et sources', () => {
  const md = buildRevisionNoteMarkdown({
    title: 'Charge du condensateur',
    content: 'La tension évolue selon $u_C(t) = E(1 - e^{-t/\\tau})$.',
    source: 'chat',
    branch: 'PC',
    chapterId: 'dipole-rc',
    sources: [
      { docName: 'Dipole RC.pdf', pages: [2, 3] },
      { key: 'S2', docName: 'Serie_RC.pdf', exerciseNumber: 1, title: 'Exercice RC' },
    ],
    updatedAt: Date.parse('2026-12-21T10:00:00Z'),
  });
  assert.match(md, /^# Charge du condensateur/);
  assert.match(md, /\*\*Chapitre :\*\*/);
  assert.match(md, /u_C\(t\) = E\(1 - e\^\{-t\/\\tau\}\)/);
  assert.match(md, /\[S2\] Serie_RC\.pdf — exercice 1 \| Exercice RC/);
  assert.match(md, /Dipole RC\.pdf — page\(s\) 2, 3/);
});
