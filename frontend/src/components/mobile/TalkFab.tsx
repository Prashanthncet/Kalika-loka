"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Portal from "@mui/material/Portal";
import MicRounded from "@mui/icons-material/MicRounded";
import { NAV_BAR_HEIGHT } from "./NavBar";

/**
 * M3 extended FAB "Talk": icon + label at the top of the page, shrinks to a 56px icon FAB once the page scrolls
 * (and grows back near the top). Portalled to <body> so the page-enter transform never moves it.
 */
export default function TalkFab() {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      if (y < 48) setSmall(false);
      else if (Math.abs(y - last) > 6) setSmall(y > last);
      last = y;
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <Portal>
      <Box
        component={motion.div}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 30, delay: 0.25 }}
        sx={{ display: { xs: "block", md: "none" }, position: "fixed", right: 16, bottom: `calc(${NAV_BAR_HEIGHT} + 16px)`, zIndex: (t) => t.zIndex.appBar - 1, "body:has(.MuiModal-root:not(.MuiModal-hidden)) &": { visibility: "hidden" } }}
      >
        <ButtonBase
          component={Link}
          href="/talk"
          aria-label="Talk with your tutor"
          sx={{
            height: 56,
            minWidth: 56,
            px: 2,
            gap: 1.25,
            borderRadius: "16px",
            bgcolor: "primary.main",
            color: "primary.contrastText",
            boxShadow: "0 8px 20px -6px rgba(90,40,10,.45), 0 2px 6px rgba(0,0,0,.12)",
            fontWeight: 700,
            fontSize: 15,
            overflow: "hidden",
            "&:active": { transform: "scale(0.96)" },
            transition: "transform 160ms",
          }}
        >
          <MicRounded />
          <AnimatePresence initial={false}>
            {!small && (
              <motion.span key="label" initial={{ width: 0, opacity: 0 }} animate={{ width: "auto", opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }} style={{ whiteSpace: "nowrap", overflow: "hidden", display: "inline-block" }}>
                Talk
              </motion.span>
            )}
          </AnimatePresence>
        </ButtonBase>
      </Box>
    </Portal>
  );
}
