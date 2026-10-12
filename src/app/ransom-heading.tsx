// The cuttings a letter can be: a face, a scrap of paper and a tilt.
const CUTTINGS = [
  "font-display border-paper bg-ink text-paper -rotate-3",
  "font-poster border-ink bg-paper text-ink rotate-2",
  "font-comic border-ink bg-paper text-crimson -rotate-1",
  "font-typewriter border-paper bg-ink text-paper rotate-3",
  "font-display border-ink bg-paper text-ink rotate-1",
];

type Letter = { character: string; cutting: string };

/**
 * Cuts a word into ransom-note letters of mixed case. The same word always
 * comes out the same, and no two neighbours share a cutting.
 */
function cutLetters(word: string): Letter[] {
  let previousChoice = -1;
  return Array.from(word, (character, index) => {
    // Any number that varies with the letter and its place will do: it only
    // has to look arbitrary. About one letter in three comes out lower case.
    const seed = character.toLowerCase().charCodeAt(0) + index * 3 + word.length;
    let choice = seed % CUTTINGS.length;
    if (choice === previousChoice) choice = (choice + 1) % CUTTINGS.length;
    previousChoice = choice;

    return {
      character: seed % 3 === 0 ? character.toLowerCase() : character.toUpperCase(),
      cutting: CUTTINGS[choice],
    };
  });
}

/**
 * A heading in the mixed-case "ransom note" style, each letter a cutting in
 * its own face. Screen readers get the plain text. Size it with a text class.
 */
export function RansomHeading({
  as: Heading,
  text,
  className = "",
}: {
  as: "h1" | "h2" | "h3";
  text: string;
  className?: string;
}) {
  return (
    <Heading className={`leading-none ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex flex-wrap gap-x-[0.35em] gap-y-[0.15em]">
        {text.split(" ").map((word, index) => (
          <span key={index} className="inline-flex items-center">
            {cutLetters(word).map(({ character, cutting }, position) => (
              <span
                key={position}
                className={`inline-block border-2 px-[0.14em] pt-[0.08em] pb-[0.02em] ${cutting}`}
              >
                {character}
              </span>
            ))}
          </span>
        ))}
      </span>
    </Heading>
  );
}
