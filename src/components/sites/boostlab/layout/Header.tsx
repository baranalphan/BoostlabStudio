"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Container } from "../ui/Layout";
import { Button } from "../ui/Button";
import { header } from "../content";
import styles from "./Header.module.css";

/**
 * Fixed header. It fades in as the page opens, and retracts upward while scrolling down,
 * returning on scroll up.
 */
export function Header() {
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Where the scroll last turned (or the header last changed), so a slow, smooth scroll
  // that moves a few pixels a frame still adds up to a direction.
  const turn = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 0) {
        setHidden(false);
        turn.current = 0;
        return;
      }
      const travelled = y - turn.current;
      if (travelled > 8) {
        setHidden(true);
        turn.current = y;
      } else if (travelled < -8) {
        setHidden(false);
        turn.current = y;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("disable-scroll", menuOpen);
    return () => document.body.classList.remove("disable-scroll");
  }, [menuOpen]);

  return (
    <header className={styles.container} data-hidden={hidden && !menuOpen ? "true" : "false"}>
      <a className={styles.skipToContent} href="#main">
        Skip to content
      </a>
      <Container>
        <div className={styles.main}>
          <div className={styles.logo}>
            <Link href="/" aria-label="Boostlab Studio home" className={styles.logoLink}>
              <Image
                src={header.logo.url}
                alt={header.logo.alt}
                width={header.logo.width}
                height={header.logo.height}
                className={styles.logoImage}
                preload
              />
              <span className={styles.logoText}>Boostlab Studio</span>
            </Link>
          </div>

          <nav className={styles.nav} aria-label="Primary">
            <ul className={styles.menu}>
              {header.links.map((link) => (
                <li key={link.label}>
                  <Button href={link.url} variant="ghost">
                    {link.label}
                  </Button>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.buttons}>
            <div className={styles.toggleButton}>
              <button
                type="button"
                className={styles.navToggle}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <span className={styles.burger} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              </button>
            </div>
          </div>
        </div>
      </Container>

      <div className={styles.mobileNav} id="mobile-nav" data-open={menuOpen ? "true" : "false"}>
        {/* The header outlives client-side navigation, so a tapped link closes the menu
            itself; otherwise it would stay open over the new page. */}
        <nav
          aria-label="Mobile"
          onClick={(event) => {
            if ((event.target as Element).closest("a")) setMenuOpen(false);
          }}
        >
          <ul className={styles.mobileMenu}>
            {header.links.map((link) => (
              <li key={link.label}>
                <Button href={link.url} variant="ghost">
                  {link.label}
                </Button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
