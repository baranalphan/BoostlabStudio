import { Container, Kicker } from "../ui/Layout";
import { SplitText } from "../ui/SplitText";
import { Reveal } from "../ui/Reveal";
import { gamesPage } from "../content";
import styles from "./GamesHero.module.css";

const { hero } = gamesPage;

/**
 * The top of the games page: the heading, centred, and under it one word between two
 * stars.
 */
export function GamesHero() {
  return (
    <section className={styles.main} aria-labelledby="games-title">
      <Container className={styles.inner}>
        <Reveal>
          <Kicker>{hero.label}</Kicker>
        </Reveal>
        <h1 className={styles.title} id="games-title">
          <SplitText>{hero.title}</SplitText>
        </h1>

        <Reveal>
          <p className={styles.word}>{hero.word}</p>
        </Reveal>
      </Container>
    </section>
  );
}
