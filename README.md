# Parallax NBA

**Application release: v1.1.0** · Static Astro dashboard powered by the Parallax analytics pipeline.

Parallax NBA combines a mathematical model for NBA game predictions with a dashboard for understanding probabilities, evaluating historical performance and making informed betting decisions. This project is adapted from work developed for the Wharton Data Science Competition.

[Open Parallax NBA](https://eshangark.com/parallax-nba/) · [Data update and deployment status](https://github.com/eshangark/parallax-nba/actions/workflows/update-live.yml) · [Technical paper](paper/main.pdf) · [LaTeX source](paper/main.tex)

The Astro V1 dashboard presents dated matchups, team Elo histories, calibration and scorecards, and a pregame contract calculator. GitHub Pages serves the dashboard from a verified source revision.

## Active forecast model

Parallax NBA uses the **v1.0.0 forecasting model** for forecasts, rankings, calibration, and downloads. The published probability adds a regularized injury correction to the base Elo forecast. The base probability drives the rating update. Teams carry half of their prior season's rating deviation forward.

Matchups show compatible saved pregame forecasts where available. Accuracy covers historical training replays and live issued forecasts, with a source filter and counts for each type. The contract calculator sizes a purchase from a dollar budget or a contract count. It estimates the standard Kalshi Quick Order fee for a single buy price and uses the issued pregame forecast to calculate fee-inclusive position totals at settlement.

## Injury data and mathematical basis

The scheduled collector reads [official NBA injury reports](https://official.nba.com/nba-injury-report-2026-27-season/), validates publication time and matchup identity, and maps unambiguous player names to ESPN IDs. Earlier completed player box scores supply expected minutes and a shrunk Game Score per minute. Separate status totals and explicit missingness indicators enter a fitted logistic correction to the base Elo log odds. Reports unavailable for a matchup trigger base Elo; partial reports remain unknown rather than healthy. See [data pipeline](docs/DATA.md#player-and-injury-inputs) and the paper for the full equations, timing and provenance.

The base probability is a covariate-adjusted [Bradley–Terry](https://doi.org/10.1093/biomet/39.3-4.324) paired-comparison model. Ratings update sequentially; the implementation does **not** perform [Whole-History Rating](https://www.remi-coulom.fr/WHR/)'s joint Bayesian optimization of historical rating trajectories. Travel, schedule and performance multipliers are empirical project choices, not formulas derived in those papers.

## Current-method replay versus original forecasts

`data/seasons/*/current-model.json` contains the active model's reconstruction of each season. Historical replays start from the earliest stored season, rebuild ratings chronologically, and carry ratings/player histories forward. The five complete seasons use saved morning report inputs and earlier player appearances in `replay-inputs.json.gz`. Current-season replays use each game's last actual pregame issuance cutoff and captured rest/travel context. Saved raw injury reports are preferred; older records can reuse saved pregame injury covariates with the current scaler and coefficients. If neither exists, the replay uses an explicit Elo fallback. Original issued probabilities are never overwritten.

The game page displays the final score alongside pregame evidence. Earlier issued revisions are retained in the local ledger for provenance. V1 downloads use the frozen bundle fingerprint to identify compatible revisions.

## Symbol dictionary

The constants below are rounded from the [v1.0.0 model bundle](models/nba-v1.0/bundle.json). The Methodology page starts with the completed-game Elo update, then shows the next matchup’s base forecast and injury correction.

<details>
<summary>Notation, English meanings, and numerical values</summary>

### Carryover and published probabilities

| Symbol | Meaning | Numerical value or range |
| --- | --- | --- |
| $\rho$ | The season-start Elo retains this fraction of the previous final deviation from 1500. | 0.5 |
| $q_i,q_j$ | The default probabilities include the fitted injury correction and sum to one. | Between 0 and 1 |
| $\mathbf d_i$ | Standardized base log odds, earlier player value/minutes by status, and report-coverage indicators form this vector. | 19 features |
| $b,\mathbf w$ | The intercept and feature weights adjust base log odds. | Intercept 0.00231409; 19 weights in the model bundle |
| $\eta$ | This penalty shrinks the logistic correction. | 0.0001 in the current release |
| $\bar m,v_p$ | Expected minutes and shrunk value use earlier played observations. | Half-life 10; value prior 80 minutes at 0.3 |
| $q_{B,i},\mathbf f_i$ | The challenger probability uses prior team, schedule, rotation and injury inputs. | 50 features |
| $T,\omega$ | Trees contribute to the challenger score; the blend controls its weight relative to Elo. | 100 trees; initial score 0.21349012; blend 1 |

### Fitted constants and fixed scales

| Symbol | Meaning | Numerical value or range |
| --- | --- | --- |
| $K$ | The base update coefficient controls how much a game can change Elo. | 13.748881 |
| $H$ | Home advantage adds this many Elo points to the home-side rating difference. | 40.03439907 |
| $c$ | The fixed rating scale converts Elo differences into probability differences. | 497.3558141 (fixed) |
| $\gamma$ | The fatigue coefficient weights the logarithm of the rest/travel index ratio. | 0.179559595 |
| $\nu$ | The travel coefficient weights venue-city distance inside the fatigue indices. | 9.534356884e-05 |
| $\beta$ | The schedule coefficient weights the prior strength-of-schedule adjustment. | 0.7081901219 |
| $\phi$ | The lead coefficient weights the logarithmic lead-retention adjustment. | 2 |
| $\lambda$ | The performance coefficient weights relative box-score performance. | 0.25 |
| $10$ | The probability exponent uses a fixed base of ten. | 10 (fixed) |
| $3$ | The fatigue indices divide absolute time-zone change by this fixed hourly scale. | 3 hours (fixed) |
| $R$ | The Haversine calculation uses this fixed Earth-radius approximation. | 6371 km |

### Learned feature weights

| Symbol | Meaning | Numerical value or range |
| --- | --- | --- |
| $\alpha_1$ | The normalized weight multiplies scaled net efficiency. | 0.0006686328527 |
| $\alpha_2$ | The normalized weight multiplies scaled effective field-goal percentage. | 0.0008033843254 |
| $\alpha_3$ | The normalized weight multiplies scaled true shooting percentage. | 0.008884867219 |
| $\alpha_4$ | The normalized weight multiplies scaled offensive-rebound rate. | 0.0007283531314 |
| $\alpha_5$ | The normalized weight multiplies scaled defensive-rebound rate. | 0.1613285001 |
| $\alpha_6$ | The normalized weight multiplies scaled assist-to-turnover ratio. | 0.8047679813 |
| $\alpha_7$ | The normalized weight multiplies scaled turnover fraction. | 0.01518263624 |
| $\alpha_8$ | The normalized weight multiplies scaled steal rate. | 0.007635644786 |

### Matchup and rating-update quantities

| Symbol | Meaning | Numerical value or range |
| --- | --- | --- |
| $i,j,O$ | In the probability equation, i is the home team and j the away team; O denotes an opponent in feature derivations. | Team identifiers |
| $g,t$ | The index g labels a game; t labels a team in win-rate notation and a time instant in the offset function. | Context dependent |
| $r_i,r_j$ | These are the team ratings available before the game. | Carryover; first anchor 1500 |
| $r_{\mathrm{new}}$ | This is a team rating after its game update, before league recentering. | Varies by game |
| $p_i,p_j$ | These are the complementary pregame probabilities of a home and away win. | Between 0 and 1; sum 1 |
| $z_i$ | The probability exponent combines the rating difference, home advantage, and fatigue adjustment. | Varies by matchup |
| $h$ | The venue indicator enables home advantage at a home venue and removes it at a neutral venue. | 1 home; 0 neutral |
| $RD_i,RD_j$ | Rest is the number of intervening Eastern-calendar dates since the previous game. | Varies; opener 3 days |
| $TD_i,TD_j$ | Travel is the estimated distance between consecutive venue cities. | Varies; opener 0 km |
| $TZ_i,TZ_j$ | Time-zone change compares dated venue offsets at the current tip-off. | Varies; opener 0 hours |
| $F_i,G_i$ | The two empirical indices combine each side's rest, travel, and time-zone context. | Varies; positive |
| $y_i\;(y)$ | The observed outcome is one for a win and zero for a loss. | 1 win; 0 loss |
| $s_i\;(s)$ | The result sign equals twice the win indicator minus one. | +1 win; -1 loss |
| $S_i\;(S)$ | Schedule strength combines the opponent's prior win rate and its prior opponents' win rates. | Varies; empty history 0.5 |
| $W_t$ | The smoothed prior win rate equals (prior wins + 1) divided by (prior games + 2). | Varies; no games 0.5 |
| $w_t,n_t$ | These are the wins and games observed for a team before the forecast cutoff. | Nonnegative integer counts |
| $\overline W_{\mathrm{opp\ history}}$ | This is the mean prior win rate of the opponent's previous opponents, counting repeats. | Varies; empty mean 0.5 |
| $LL_i,LL_j$ | Largest lead is the maximum points advantage achieved by each team during the completed game. | Nonnegative point counts |
| $L_i\;(L)$ | Lead retention divides absolute final margin by the larger of both teams' largest leads. | Greater than 0; at most 1 |
| $\mathrm{Score}$ | The box-score total is the weighted sum of the scaled box-score features. | Varies by team-game |
| $\mathrm{Perf}$ | The aggregate game performance factor (AGPF) applies a clipped sigmoid to the weighted Score. | From 0.000001 to 0.999999 |
| $\mathrm{PriorPerf}$ | The baseline is the expanding mean of the team's prior game-performance values. | Varies; opener uses current Perf |
| $P$ | The performance adjustment factor (PAF) compares current game performance with its prior baseline and clips the ratio. | From 0.25 to 4; opener 1 |
| $n$ | The prior-performance average divides the sum of a team's earlier game-performance scores by this count. | Number of prior team games |
| $M_S$ | The schedule multiplier equals one plus the result sign times beta times schedule strength. | Varies by game |
| $M_L$ | The lead multiplier equals one plus phi times the base-two logarithm of one plus lead retention. | Varies by game |
| $M_P$ | The performance multiplier equals one plus the result sign times lambda times (P minus one). | Varies by game |
| $\Delta r$ | The rating change equals the base outcome error multiplied by the three adjustment factors. | Varies by game |

### Box-score features and counts

| Symbol | Meaning | Numerical value or range |
| --- | --- | --- |
| $X_1$ | The feature measures point differential per 100 estimated team possessions. | Varies by team-game |
| $X_2$ | The feature credits three-point makes with half an additional made shot. | Varies by team-game |
| $X_3$ | The feature measures points per twice the estimated shooting opportunities. | Varies by team-game |
| $X_4$ | The feature divides offensive rebounds by offensive rebounds plus opponent defensive rebounds. | Varies by team-game |
| $X_5$ | The feature divides defensive rebounds by defensive rebounds plus opponent offensive rebounds. | Varies by team-game |
| $X_6$ | The feature divides assists by player turnovers, using a denominator of one for zero turnovers. | Varies by team-game |
| $X_7$ | The feature divides player turnovers by field-goal attempts plus 0.44 free-throw attempts plus player turnovers. | Varies by team-game |
| $X_8$ | The feature divides steals by estimated opponent possessions. | Varies by team-game |
| $x_k$ | The scaled features follow (X1/10, X2, X3, X4, X5, X6/3, -X7, X8). | Fixed transformation |
| $\mathrm{Poss},\mathrm{Poss}_O$ | Estimated possessions equal field-goal attempts plus 0.44 free-throw attempts minus offensive rebounds plus player turnovers. | Varies; coefficient 0.44 |
| $PTS,PTS_O$ | These counts record points scored by the team and its opponent. | Points in the completed game |
| $FGM,FGA$ | These counts record field goals made and attempted. | Nonnegative integer counts |
| $3PM$ | This count records made three-point field goals. | Nonnegative integer count |
| $FTA$ | This count records free throws attempted. | Nonnegative integer count |
| $OREB,DREB$ | These counts record offensive and defensive rebounds; an O subscript denotes opponent counts. | Nonnegative integer counts |
| $AST,TOV,STL$ | These counts record assists, summed player turnovers, and steals. | Nonnegative integer counts |

### Fitting, evaluation, and travel notation

| Symbol | Meaning | Numerical value or range |
| --- | --- | --- |
| $\theta$ | The fitted parameter vector contains seven scalar coefficients and seven independent feature-weight logits. | 14 free coordinates |
| $\mathcal L(\theta)$ | Training loss is the mean binary log loss across eligible training games. | 0.6159695469 at fitted solution |
| $N$ | The number of eligible games normalizes a stated fitting or evaluation score. | 5370 release fit; 3690 new evaluation |
| $u_1$ | This softmax logit parameterizes feature weight alpha1 relative to alpha8. | -2.435347556 |
| $u_2$ | This softmax logit parameterizes feature weight alpha2 relative to alpha8. | -2.251749454 |
| $u_3$ | This softmax logit parameterizes feature weight alpha3 relative to alpha8. | 0.1515221307 |
| $u_4$ | This softmax logit parameterizes feature weight alpha4 relative to alpha8. | -2.349796664 |
| $u_5$ | This softmax logit parameterizes feature weight alpha5 relative to alpha8. | 3.050615273 |
| $u_6$ | This softmax logit parameterizes feature weight alpha6 relative to alpha8. | 4.657726628 |
| $u_7$ | This softmax logit parameterizes feature weight alpha7 relative to alpha8. | 0.6873250356 |
| $u_8$ | The final softmax logit is fixed to identify the normalized feature weights. | 0 (fixed) |
| $\varphi_1,\varphi_2,\ell_1,\ell_2$ | These are the latitudes and longitudes of consecutive venue cities, expressed in radians. | Varies by venue |
| $a_v$ | The Haversine intermediate combines the angular latitude and longitude differences. | Between 0 and 1 |
| $v,o(v,t)$ | The venue v and its UTC-offset function define a location's dated time-zone offset. | Venue dependent; hours |
| $\ln,\log_2,\exp$ | These functions are the natural logarithm, base-two logarithm, and natural exponential. | Function definitions |
| $\operatorname{clip}$ | Clipping limits an input to its stated lower and upper bounds. | Bounds stated above |

</details>

## Run locally

Use Python 3.12, Node.js 24 and pnpm. Start in the project root.

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python scripts/build_analytics.py --output local/releases/example
export PARALLAX_DATA_DIR="$PWD/local/releases/example/site"
cd web
pnpm install --frozen-lockfile
pnpm build
pnpm preview --host 127.0.0.1 --port 4321
```

Open [the local V1 dashboard](http://127.0.0.1:4321/parallax-nba/). The stored source snapshots support an offline analytics build. See the [refresh instructions](docs/ANALYTICS.md) for collecting newer results and forecasts.

## Data and code

The repository includes **6,150 games and 12,300 team-game records** across five complete regular seasons, 2021–22 through 2025–26. Basketball records come from ESPN through SportsDataverse archives and primary summaries; official NBA reports supply timestamped injury designations, and GeoNames supplies city coordinates and time zones.

| Directory | Contents |
| --- | --- |
| `nba_forecast/` | Rating engine, ingestion, replay, fitting, and live state |
| `data/seasons/` | Clean records, derived features, historical snapshots, live ledger |
| `models/` | Frozen parameters, fitting reports, and comparator results |
| `scripts/` | Collection, fitting, publishing, and evaluation commands |
| `tests/` | Model, data, timing, live-state, and interface checks |
| `paper/` | Technical paper and LaTeX source |
| `docs/` | Dataset guide, reproducibility instructions, and evaluation results |

- [Data and sources](docs/DATA.md): file definitions, validation, timing, attribution, and reuse notices.
- [Development and operation](docs/DEVELOPMENT.md): research reproduction, tests, updates, hosting, and contribution guidelines.
- [Evaluation](docs/EVALUATION.md): simple Elo comparisons, chronological diagnostics, and uncertainty.

## License

Original project code and documentation use the [MIT License](LICENSE). Provider records, raw-source test fixtures, datasets, and third-party materials retain their separate rights and attribution notices; see [data and sources](docs/DATA.md#sources-and-reuse).

## Validation

Run `python -m unittest discover -s tests -v` and `python scripts/audit_comparisons.py` from the project root. Run the [browser suite](web/README.md) after building the site. The local comparison audit checks identical game sets, teams, outcomes, cutoffs, eligibility and source identifiers. The website uses the active forecast bundle only. The source ledger and comparison records are retained for local reproducibility.

---

[Eshan Garkhedkar](https://eshangark.com/)
