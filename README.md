# NHL In-Game Win Probability & Pull-the-Goalie Optimizer

An interactive hockey analytics engine and web dashboard that determines the mathematically optimal time to pull the goalie in the 3rd period based on score differential, matchup-specific team strength, zone-setup delays, and 6v5 shift fatigue.

Built with a **Polars + NumPy** backward-induction Markov solver trained on **636,662 NHL shot events (2021–2026)** from [MoneyPuck.com](https://moneypuck.com/data.htm), paired with a **React + Vite + Tailwind CSS** interactive dashboard.

---

## Key Features

* **Empirical State Reconstruction (`src/goalie_pull_optimizer.ipynb`)**


* Parses 2021–2026 MoneyPuck shot-by-shot logs using `polars` to reconstruct pre-shot score differentials (`home_diff`) and elapsed manpower/score-state durations (`5v5_tied`, `5v5_down1`, `5v5_down2`, `6v5_down1`, `6v5_down2`).


* Extracts stabilized per-second expected goals rates ($\lambda_{\text{for}}$, $\lambda_{\text{against}}$) across more than 5.4 million seconds of 3rd-period play.




* **Matchup-Calibrated Backward-Induction Markov Solver**


* Solves the continuous-time dynamic programming problem backward second-by-second across the final 10 minutes of regulation (`10:00` down to `0:00`).


* Dynamically scales league scoring rates and projected overtime win share using 2025–2026 team-level 5v5 offensive (`xGF/60`) and defensive (`xGA/60`) multipliers for all 32 NHL franchises.


* Incorporates real-world tactical constraints: a one-time faceoff/zone-entry setup delay (`8s`–`12s`) and continuous 6v5 shift fatigue decay.




* **NHL Coach Aggressiveness Audit**


* Benchmarks actual 2025–2026 3rd-period pulling behavior across the league against the model's mathematical optimum, quantifying Win Probability left on the table by conservative late pulls.




* **Interactive Web Dashboard (`web/`)**


* Real-time matchup selector for any two NHL teams, score deficit toggle (`-1` or `-2`), adjustable setup-cost and fatigue sliders, interactive Win Probability trajectory chart, and live JSON import from the Jupyter notebook.





---

## Repository Structure

```text
nhl-goalie-optimizer/
├── .gitignore
├── README.md
├── data/                             # Place MoneyPuck shot ZIPs here (excluded from Git)
├── src/
│   └── goalie_pull_optimizer.ipynb   # Data ingestion, Markov solver, and coach audit
└── web/                              # Interactive React + Vite + Tailwind web app
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        └── main.jsx

```

---

## Mathematical Overview

At each second $t \in [3000, 3600]$ in the 3rd period and score differential $\Delta S \in \{+1, 0, -1, -2, -3\}$, the value function $V(\Delta S, t)$ tracks regulation + overtime win probability with terminal boundary conditions at $t = 3600$:

$$V(\Delta S, 3600) = \begin{cases} 1.0 & \text{if } \Delta S > 0 \\ P_{\text{OT}}(\text{Team}_A, \text{Team}_B) & \text{if } \Delta S = 0 \\ 0.0 & \text{if } \Delta S < 0 \end{cases}$$

For a trailing team with offensive multiplier $O_{\text{tr}}$ facing a leading team with defensive multiplier $D_{\text{ld}}$, transition rates scale by $M_{\text{for}} = O_{\text{tr}} \cdot D_{\text{ld}}$ and $M_{\text{against}} = O_{\text{ld}} \cdot D_{\text{tr}}$. The optimal pull threshold $t^*$ is the earliest remaining game clock time where committing to `6v5` (after burning a one-time setup delay $\tau_{\text{setup}}$) exceeds the `Pure 5v5` baseline win probability:

$$V_{6\text{v}5}(\Delta S, t + \tau_{\text{setup}}) > V_{5\text{v}5}(\Delta S, t)$$

---

## Empirical Highlights (2021–2026 Data)

| Game State | Total Seconds | xGF / 60 | xGA / 60 |
| --- | --- | --- | --- |
| `5v5_tied` | 1,453,040

 | 2.44

 | 2.44

 |
| `5v5_down1` | 2,152,181

 | 2.80

 | 2.28

 |
| `5v5_down2` | 1,352,164

 | 3.07

 | 2.28

 |
| `6v5_down1` | 256,512

 | 6.35

 | 15.34

 |
| `6v5_down2` | 198,672

 | 9.27

 | 10.47

 |

* **Matchup Sensitivity:** High-event offensive clubs (e.g., `CAR` trailing `FLA`) achieve peak Win Probability gains (`+2.88%`) by pulling as early as **5:46** remaining when down 1, whereas tighter defensive matchups (`FLA` trailing `CAR`) optimize at **4:31** remaining (`+1.34%` gain).


* **Coaching Conservatism Gap:** Even the two most aggressive NHL teams in the 2025–2026 audit—Colorado (`2:10` avg remaining) and Florida (`2:06` avg remaining)—wait roughly **2.5 to 3.0 minutes later** than optimal.



---

## Getting Started

### 1. Run the Python Analysis Notebook

1. Download `shots_2021-2025.zip` and `shots_2026.zip` from [MoneyPuck Data](https://moneypuck.com/data.htm) and place them inside `data/`.


2. Install Python dependencies:
```bash
pip install polars numpy matplotlib jupyter

```


3. Open and run `src/goalie_pull_optimizer.ipynb`.



### 2. Run the Interactive React Dashboard

```bash
cd web
npm install
npm run dev

```

Open `http://localhost:5173` in your browser.

---

## Data Attribution

Shot-by-shot event data and expected goals (`xGoal`) values are sourced from **[MoneyPuck.com](https://moneypuck.com/data.htm)**.
