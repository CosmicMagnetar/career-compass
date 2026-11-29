# Career Compass

Career Compass helps students explore technical roles. It ranks five roles against a self-reported profile, explains matched and missing skills, and schedules practice projects against the student's available hours.

[**Live site**](https://career-compass-ten-sooty.vercel.app/) · [**Roadmap generator**](https://career-compass-ten-sooty.vercel.app/compass.html#learning-roadmap)

## Run locally

Requires Python 3.9 or later and no packages or API keys.

```sh
python3 compass.py student.json
python3 compass.py student.json --json
python3 preview.py
```

Open http://127.0.0.1:8782/ after starting the preview.

Copy the example profile to try your own interests, skill levels from 0 to 3, and study hours per week. The JSON command emits all five roles. The default command produces a readable report for the top three.

## How it works

The prototype fits a TF-IDF model on its local role descriptions and compares a student's interests using cosine similarity. It combines interest similarity and coverage of role-specific skill targets. The scheduler assigns practice tasks in gap-priority order using a fixed three hours per gap level. The catalogue and time estimates are hand-authored and serve as exploration prompts.

## Demo recording

[Watch the Career Compass demo](demo.mp4). It shows the student profile, the ranked recommendations and skill gaps, and how increasing weekly study time changes the roadmap.
