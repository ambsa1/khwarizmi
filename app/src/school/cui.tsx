// Small pieces of the curriculum lesson screens (sizes from the one type table in styles/curriculum.css):
//   <Say>   a line of text with its «اسمع تاني» button (only when the line has a voice in the index)
//   <Cards> answer cards: in grade 2 the first touch reads the card aloud and selects it; a second touch (or «تأكيد») answers
import { g } from './book';
import { cardPic } from './gfig';
import { Voice, hasVoice, useSpeaking } from './voice';

export type Line = { id: string | null; text: string };
const Speaker = () => <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.5 8.5 0 0 1 0 12" fill="none" /></svg>;

export function Say({ book, line, gender, kind = 'q' }: { book: string; line: Line; gender: 'm' | 'f'; kind?: 'q' | 'note' | 'reply' | 'hint' | 'big' }) {
  const speaking = useSpeaking();
  const can = !!line.id && hasVoice(book, line.id);
  return (
    <div className={`say say-${kind}`}>
      <p className="say-text">{g(line.text, gender)}</p>
      {can && (
        <button className={'listen' + (speaking === line.id ? ' on' : '')} aria-label={g('{اسمع|اسمعي} مرة أخرى', gender)}
          onClick={() => { void Voice.say(book, line.id!, gender); }}>
          <Speaker />
        </button>
      )}
    </div>
  );
}

export type CardView = { key: string; text: string; id: string | null; state?: 'faded' | 'right' | 'glow' | 'off' };
export function Cards({ book, cards, gender, selected, onSelect, onAnswer, numeric }: {
  book: string; cards: CardView[]; gender: 'm' | 'f'; selected: string | null;
  onSelect: (k: string) => void; onAnswer: (k: string) => void; numeric?: boolean;
}) {
  return (
    <div className={'cards n' + cards.length + (numeric ? ' numeric' : '')} role="group">
      {cards.map(c => (
        <button key={c.key} className={'ccard' + (selected === c.key ? ' sel' : '') + (c.state ? ' ' + c.state : '')}
          disabled={c.state === 'faded' || c.state === 'off' || c.state === 'right'}
          onClick={() => {
            Voice.stop();
            if (selected === c.key) { onAnswer(c.key); return; }
            onSelect(c.key);
            if (c.id) void Voice.say(book, c.id, gender);
          }}>
          {cardPic(c.text) ? <>{cardPic(c.text)}<span className="sr-only">{c.text}</span></> : g(c.text, gender)}
        </button>
      ))}
    </div>
  );
}
