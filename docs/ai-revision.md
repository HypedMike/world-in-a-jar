# How I monitored and reviewed the AI

I started by brainstorming with the AI about what the requirements were and how I could build the project. I also had the AI write its own guidelines in `AGENTS.md` and `CLAUDE.md`. I then let the AI write the first rough draft.

## Project structure

I started by reviewing how the AI had structured the project. It was kind of messy at first, so I decided to use a feature-based approach, which I consider more scalable (I did not know what this project would lead to).

## Domain review

After that, I started reviewing each domain individually to check whether the AI had followed what we had brainstormed previously. If something did not match, or I just did not like how it turned out, I asked the AI to change it or changed it myself. I had the AI update the docs and requirements automatically. I also made it write a document describing what each domain was about so that the AI could avoid messing up the responsibilities of each feature folder.

## Feature updates

I had to fix and tune many features. I would always ask the AI to write tests. I find this is the most reliable way to make the AI question its own choices, even more than simply testing the whole project end to end.

## How I checked the output

Prompts and answers are in [AI_LOG.md](AI_LOG.md). These are the main ways the output was checked, with an example of each.

- **By hand.** [One update](hand-worked-update.md) is worked out on paper on a 3×1 grid where every move is forced. Tests compare the same grid with the code: the rabbit escapes when it moves first and is eaten when the fox does.
- **By replaying.** All randomness comes from a seed, so the same start and settings must give the same run. Tests check this. They also check that the two versions of the model (one object per animal, and the compact one) give identical runs.
- **By using the app.** I noticed that the jar still lagged while the Monitor showed 117 frames per second. The AI had treated that number as proof of a smooth jar, but it counts screen refreshes, not redraws of the jar. Its earlier answers were wrong and were corrected.
- **By trying extreme cases.** A 300,000-tick history crashed the function that summarises a run. It was fixed, and a test now covers that case.
- **By looking things up.** I checked online whether a browser page can read CPU and memory use. It depends heavily on the browser.
- **Against the brief.** I asked the AI to compare the project with the requirements.

## When the AI was wrong

The clearest case is the [update order](update-order.md). The first explanation said that letting foxes act first would always get the most rabbits eaten. Real runs showed the opposite at a birth chance of 0.3: foxes peaked higher when rabbits acted first, on all 200 random starts tried. The reason is that babies born before the hunt can be eaten in the same tick. The explanation was corrected.

I also rejected or removed work that ran correctly but did not suit the project: the first folder structure, and a feature that made animals appear at random.
