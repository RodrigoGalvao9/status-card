# Accessibility

Status Card aims to make generated status cards usable by as many people as
possible. Accessibility is an ongoing effort, and reports and contributions
that help identify barriers are welcome. This project has not been audited for,
and does not claim conformance with, a particular accessibility standard.

## Supported environments

The output is an SVG intended for embedding in GitHub profile READMEs and for
viewing in modern browsers or other viewers that support SVG. Assistive
technology support depends on the platform displaying the SVG and its
integration with that platform.

The generated SVG has an accessible image role and label, and its contribution
calendar includes per-day text labels. Language-bar animations respect the
viewer’s reduced-motion preference when the SVG host honors that preference.
The project does not currently test a specific browser and screen-reader
combination.

## Known limitations

- A card is presented as an image, not as a structured, interactive data table.
  Its accessible label does not provide a complete text equivalent for every
  metric or chart.
- Charts use visual layout and color. The built-in high-contrast theme may help,
  but custom colors, backgrounds, fonts, or small font sizes can reduce
  readability and contrast.
- Reduced-motion behavior depends on the SVG host honoring the relevant
  preference.

If a card communicates important information, consider adding a nearby text
summary in your README as well. Choose colors and font sizes that remain easy to
read.

## Reporting an accessibility barrier

Open a **Feature request** issue in English or Portuguese and mention
“accessibility” in the title. Include the relevant card or configuration, the
browser or viewer and assistive technology (if applicable), what you expected,
and what happened instead. Remove tokens, private repository names, and other
sensitive information before posting. If you cannot use the issue form, contact
[@RodrigoGalvao9](https://github.com/RodrigoGalvao9) through GitHub.
