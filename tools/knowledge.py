"""Evidence-based hypertrophy knowledge: biomechanics, volume landmarks, and Do's & Don'ts.

Merged into public/data/muscles.json and public/data/exercises.json by tools/build_data.py.
Written in a concise, coaching-first style focused on mechanical tension, deep stretch under load,
joint health, and stimulus-to-fatigue ratio (SFR).
"""

# ------------------------------------------------------------------ 20 muscles: deep anatomy & RP landmarks
# Each muscle entry:
#   attachments: plain-English origin -> insertion
#   action: primary joint movements
#   antagonists: opposing muscle ids (must be canonical ids from exdata.MUSCLES)
#   stretch: how length-tension & deep stretch apply to hypertrophy for this muscle
#   landmarks: { sets, freq, reps, sfr }
#   dos: 3-4 actionable execution principles
#   donts: 3-4 concrete mistakes + why they rob stimulus or irritate joints
MUSCLE_KNOWLEDGE = {
    "chest": {
        "attachments": "Collarbone, sternum & ribs → upper arm bone (humerus)",
        "action": "Brings the upper arms across the body (horizontal adduction) and presses them forward",
        "antagonists": ["mid-back", "rear-delts"],
        "stretch": "The pecs respond exceptionally well to deep-stretch loading. Touch the chest with control on barbell presses, sink past the torso on dumbbell/cambered presses and dips, and pause briefly at the bottom.",
        "landmarks": {
            "sets": "10–20 sets/wk",
            "freq": "2–3×/wk",
            "reps": "5–15 reps",
            "sfr": "Deep dumbbell/machine presses and cable flyes give huge pec stimulus per unit of joint fatigue; cap heavy flat barbell volume if front delts or pec tendons ache.",
        },
        "dos": [
            "Retract and depress your shoulder blades into the bench before unracking and keep your chest proud.",
            "Lower under control (2–3 s) to a deep pec stretch and pause briefly at the bottom instead of bouncing.",
            "Match your arm path to the fibres you want: 30° incline for upper, flat for mid, slight decline or dips for lower.",
            "Pair a heavy compound press with a stretch-focused isolation (cable fly or pec deck) to train full horizontal adduction.",
        ],
        "donts": [
            "Flaring elbows straight out at 90° — shifts stress into the front shoulder capsule and invites impingement.",
            "Cutting depth short a few inches above the chest — skips the highest-growth stretched portion of the rep.",
            "Letting shoulders roll forward at the top of presses or flyes — hands tension off to the front delts.",
            "Stacking too many redundant flat presses in one session — drives joint fatigue faster than pec growth.",
        ],
    },
    "front-delts": {
        "attachments": "Outer collarbone (clavicle) → outer upper arm (deltoid tuberosity)",
        "action": "Raises the arm forward (shoulder flexion) and assists every horizontal and overhead press",
        "antagonists": ["rear-delts", "lats"],
        "stretch": "Already heavily stretched at the bottom of incline presses, dips, and overhead presses; direct front raises only add value if pressing volume is very low.",
        "landmarks": {
            "sets": "0–8 direct sets/wk",
            "freq": "1–3×/wk",
            "reps": "6–15 reps",
            "sfr": "Heavy chest pressing already supplies massive indirect volume. Most lifters only need 1–2 overhead pressing movements per week rather than extra front raises.",
        },
        "dos": [
            "Press slightly in front of the torso in the scapular plane (~30° forward of pure side) for happy shoulders.",
            "Lower the bar or dumbbells down to clavicle/ear height with control for full range of motion.",
            "Brace your abs and glutes on standing overhead presses so your ribcage stays stacked over your pelvis.",
        ],
        "donts": [
            "Doing lots of front raises on top of heavy bench and incline work — usually adds shoulder irritation with little extra growth.",
            "Leaning far back on standing overhead press — turns it into an awkward high-incline press and compresses the low back.",
            "Pressing behind the neck without great thoracic and shoulder mobility — high risk for shoulder impingement.",
        ],
    },
    "side-delts": {
        "attachments": "Top of the shoulder blade (acromion) → outer upper arm (humerus)",
        "action": "Raises the arm out to the side (shoulder abduction) — builds shoulder width and the V-taper",
        "antagonists": ["lats", "chest"],
        "stretch": "Dumbbells have zero tension at the very bottom; cables set at wrist/thigh height or leaning incline laterals load the side delt right in the stretched start position.",
        "landmarks": {
            "sets": "12–22 sets/wk",
            "freq": "3–5×/wk",
            "reps": "10–20+ reps",
            "sfr": "Tiny muscle with very fast recovery and low systemic fatigue — thrives on frequent, strict, higher-rep sets close to failure.",
        },
        "dos": [
            "Raise in the scapular plane (~20–30° forward of your torso) rather than straight out to the sides.",
            "Think about pushing the weights outward toward the walls, not lifting them straight up.",
            "Use cables or an incline bench regularly so the bottom stretched portion actually has tension.",
            "Control the lowering (2–3 s) — eccentric control matters huge on light isolation work.",
        ],
        "donts": [
            "Going too heavy and swinging your hips — momentum skips the bottom and upper traps steal the top.",
            "Shrugging shoulders toward your ears — shifts tension from lateral delts to upper traps.",
            "Rotating thumbs sharply down ('pouring the pitcher') — internally rotates the shoulder and pinches tendons.",
        ],
    },
    "rear-delts": {
        "attachments": "Rear ridge of the shoulder blade (scapular spine) → outer upper arm (humerus)",
        "action": "Pulls the upper arm back and out (horizontal abduction) and externally rotates the shoulder",
        "antagonists": ["front-delts", "chest"],
        "stretch": "Loaded well across the body at the start of reverse pec deck and cross-body cable flyes; keep the shoulder blades mostly still so the rear delt actually stretches.",
        "landmarks": {
            "sets": "10–18 sets/wk",
            "freq": "2–4×/wk",
            "reps": "12–20+ reps",
            "sfr": "Very fast recovery and low fatigue — easy to superset or hit 3–4 times a week with crisp, light reps.",
        },
        "dos": [
            "Sweep the upper arms wide and out at ~45–60° from your torso — not tucked tight (lats) and not pinched hard (mid-back).",
            "Keep your shoulder blades relatively quiet on reverse flyes so the shoulder joint does the work, not the rhomboids.",
            "Pause for a half-second at peak contraction and lower slowly back across the stretch.",
        ],
        "donts": [
            "Using heavy weights and jerking with your lower back — turns a precision isolation move into a sloppy row.",
            "Squeezing shoulder blades together first on reverse pec deck — rhomboids and mid-traps take over immediately.",
            "Letting elbows drop straight down on face pulls — keep elbows high so rear delts and external rotators stay loaded.",
        ],
    },
    "traps": {
        "attachments": "Base of skull & entire upper/mid spine → collarbone and shoulder blade (scapula)",
        "action": "Upper fibres elevate the shoulder blades; mid fibres retract them; lower fibres depress and stabilize them",
        "antagonists": ["lats", "chest"],
        "stretch": "Let the shoulders sink all the way down under load on shrugs (deep scapular depression) and protract fully on rows to train the mid/lower traps.",
        "landmarks": {
            "sets": "8–16 sets/wk",
            "freq": "2–4×/wk",
            "reps": "10–20 reps",
            "sfr": "Upper traps recover quickly and get indirect work from deadlifts and rows; strict paused shrugs give far more growth than heavy ego half-reps.",
        },
        "dos": [
            "Pull straight up toward your ears (or slightly up-and-back with a mild forward lean) and pause a full beat at the top.",
            "Let your shoulders drop into a full stretch at the bottom of every shrug rep.",
            "Use straps if grip fails before your traps do — don't let forearms cap trap stimulus.",
        ],
        "donts": [
            "Rolling your shoulders in circles on shrugs — adds zero mechanical tension and grinds the shoulder joint.",
            "Poking your chin forward like a chicken to fake range of motion — strains the cervical spine.",
            "Using massive weight that barely moves an inch — bounce-shrugs mostly load ligaments, not muscle fibres.",
        ],
    },
    "lats": {
        "attachments": "Lower spine, pelvis & lower ribs → front of the upper arm bone (humerus)",
        "action": "Pulls the upper arm down (adduction) and straight back (extension) toward the hips",
        "antagonists": ["front-delts", "side-delts"],
        "stretch": "Lats reach peak stretch with the arm overhead and slightly in front of the torso. Pause briefly in the dead-hang / fully reached top of every pulldown, pull-up, and pullover.",
        "landmarks": {
            "sets": "10–20 sets/wk",
            "freq": "2–4×/wk",
            "reps": "6–15 reps",
            "sfr": "Vertical pulls and tight-elbow sagittal rows build width with moderate fatigue; use lifting straps when grip fatigues before the lats.",
        },
        "dos": [
            "Think of your hands as hooks and drive your elbows down toward your hips/front pockets.",
            "Reach all the way into a full overhead stretch at the top of pulldowns and pull-ups before starting the next rep.",
            "Keep elbows relatively close to your sides on narrow rows and pulldowns to bias lats over mid-back.",
            "Use lifting straps on heavy back work if your forearms give out before your lats hit near-failure.",
        ],
        "donts": [
            "Pulling elbows far behind your torso on lat rows — once the elbow passes the torso, lats lose leverage and rear delts/mid-back take over.",
            "Leaning way back on lat pulldowns to swing the stack down — turns a vertical pull into a momentum row.",
            "Cutting the top third of pull-ups or pulldowns short — misses the best stretched growth zone.",
            "Curling with your biceps and shrugging shoulders up instead of depressing the shoulder blades first.",
        ],
    },
    "mid-back": {
        "attachments": "Upper/mid thoracic spine → inner border of the shoulder blade (rhomboids & mid/lower traps)",
        "action": "Pulls the shoulder blades together (retraction) and holds upper-back posture against heavy loads",
        "antagonists": ["chest"],
        "stretch": "Allow your shoulder blades to glide forward around your ribcage at the bottom of every row (controlled protraction) before pulling them back together.",
        "landmarks": {
            "sets": "10–20 sets/wk",
            "freq": "2–3×/wk",
            "reps": "6–15 reps",
            "sfr": "Chest-supported rows (incline DB, machine, T-bar) deliver elite mid-back stimulus without taxing your lower back.",
        },
        "dos": [
            "Let your shoulder blades protract (stretch forward) at the bottom of every row, then retract and squeeze at the top.",
            "Row with elbows angled ~45–75° out from your ribs to hit rhomboids and mid-traps directly.",
            "Include chest-supported rows alongside free-weight rows so lower-back fatigue doesn't limit mid-back growth.",
            "Pause briefly at chest/rib touch on every rep — if you can't pause it, the weight is too heavy.",
        ],
        "donts": [
            "Standing more upright rep by rep on barbell rows — turns a mid-back row into a sloppy shrug.",
            "Heaving with your hips and lower back to yank the handle — robs mid-back tension and spikes injury risk.",
            "Keeping shoulder blades locked back the entire set — skips the full stretch-and-retract cycle that grows rhomboids and traps.",
        ],
    },
    "lower-back": {
        "attachments": "Pelvis & sacrum → running vertically along the ribs and entire spine (erector spinae)",
        "action": "Extends the spine and resists spinal rounding during squats, hinges, and heavy rows",
        "antagonists": ["abs"],
        "stretch": "Back extensions and hinges load the erectors strongly; controlled spinal flexion/extension is trainable ONLY with light, progressive load — keep the spine rigid under heavy axial loads.",
        "landmarks": {
            "sets": "4–10 direct sets/wk",
            "freq": "1–2×/wk",
            "reps": "5–15 reps",
            "sfr": "Gets heavy indirect work from squats, RDLs, and bent rows, and recovers slower than almost any other muscle — respect fatigue here.",
        },
        "dos": [
            "Brace your entire midsection 360° (big breath into your belly/sides) before initiating heavy hinges.",
            "Hinge smoothly from the hips on deadlifts and good mornings while keeping the spine locked in neutral.",
            "Use 45° back extensions for high-SFR direct erector work without beating up your nervous system.",
        ],
        "donts": [
            "Hyperextending (over-arching backward) at the top of deadlifts or back extensions — jams lumbar facet joints.",
            "Jerking the bar off the floor before taking the slack out — causes sudden lower-back rounding.",
            "Programming heavy deadlifts, barbell rows, and good mornings back-to-back — accumulates crushing axial fatigue.",
        ],
    },
    "biceps": {
        "attachments": "Shoulder blade (two heads: long & short) → forearm radius bone (plus deep brachialis: humerus → ulna)",
        "action": "Bends the elbow (flexion), rotates the palm upward (supination), and assists shoulder flexion",
        "antagonists": ["triceps"],
        "stretch": "Because the biceps cross the shoulder, curling with the upper arm behind the torso (incline DB or behind-the-back cable curl) maximizes the stretch; preacher curls peak tension at the bottom with the arm forward.",
        "landmarks": {
            "sets": "10–20 sets/wk",
            "freq": "2–4×/wk",
            "reps": "8–20 reps",
            "sfr": "Recovers quickly with very low systemic fatigue — benefits from strict form, full elbow extension at the bottom, and varied shoulder positions.",
        },
        "dos": [
            "Lower all the way to full (controlled) elbow extension at the bottom of every rep for maximum stretch.",
            "Keep your upper arms pinned still — pivot purely around the elbow joint.",
            "Mix arm positions across the week: incline/bayesian for stretch, preacher for strict bottom load, hammer for brachialis.",
            "Turn the pinky slightly up as you curl dumbbells to train full forearm supination.",
        ],
        "donts": [
            "Swinging your torso and kicking elbows forward to heave the weight up — shifts load onto front delts and momentum.",
            "Stopping short of straightening the arm at the bottom — throws away the highest-stimulus stretched range.",
            "Curling your wrists inward aggressively — shifts effort to forearm flexors and can irritate the inner elbow.",
        ],
    },
    "triceps": {
        "attachments": "Shoulder blade (long head) & upper humerus (lateral & medial heads) → point of the elbow (olecranon)",
        "action": "Straightens the elbow (extension); the long head also pulls the upper arm down/back",
        "antagonists": ["biceps"],
        "stretch": "The long head is the biggest part of the triceps and ONLY reaches full stretch with the arm raised overhead — overhead extensions and skullcrushers consistently outperform pushdowns alone.",
        "landmarks": {
            "sets": "8–16 direct sets/wk",
            "freq": "2–4×/wk",
            "reps": "8–20 reps",
            "sfr": "Pressing already taxes lateral/medial heads; pair one overhead extension (long head stretch) with one pushdown or close-grip press.",
        },
        "dos": [
            "Include overhead extensions (cable or DB) every week to load the long head in its deeply stretched position.",
            "Bend the elbow fully on every rep (deep forearm-to-biceps stretch) before extending smoothly.",
            "Keep elbows locked in place on pushdowns and skullcrushers so the movement stays pure elbow extension.",
            "Warm up elbows with light pushdowns before heavy skullcrushers or dips to keep tendons comfortable.",
        ],
        "donts": [
            "Doing only rope pushdowns and skipping overhead work — leaves the largest head (long head) under-stretched.",
            "Leaning over a pushdown bar and pushing down with your chest/shoulders instead of hinging at the elbows.",
            "Pushing through sharp elbow tendon pain on heavy EZ-bar skullcrushers — swap to cables or DBs immediately.",
        ],
    },
    "forearms": {
        "attachments": "Inner & outer elbow (epicondyles) → wrist, hand & fingers (plus brachioradialis crossing the elbow)",
        "action": "Flexes and extends the wrist, rotates the forearm, drives grip strength, and assists elbow flexion",
        "antagonists": ["forearms"],
        "stretch": "Let the bar roll gently toward the fingertips at the bottom of wrist curls, then curl smoothly through full wrist flexion; control the bottom stretch on reverse curls.",
        "landmarks": {
            "sets": "6–14 direct sets/wk",
            "freq": "2–4×/wk",
            "reps": "12–25 reps",
            "sfr": "Very low systemic fatigue and fast recovery; train at the end of workouts so forearm pump never limits your back or bicep lifts.",
        },
        "dos": [
            "Train all three areas over the week: flexors (wrist curls), extensors (reverse wrist curls), and brachioradialis (hammer/reverse curls).",
            "Place direct forearm work at the end of a session so grip fatigue never compromises rows or pulls.",
            "Use smooth, controlled full-range reps instead of jerky bouncing.",
        ],
        "donts": [
            "Bouncing heavy weight at the bottom of wrist curls — risks wrist tendonitis and carpal irritation.",
            "Training forearms before heavy pulling — weakens grip and cuts back stimulus short.",
            "Using only static holds — dynamic wrist curls and hammer curls grow forearm muscles far faster than hangs alone.",
        ],
    },
    "abs": {
        "attachments": "Lower sternum & ribs (5th–7th) → front of the pelvis (pubic bone)",
        "action": "Flexes the spine (curls ribs toward pelvis or pelvis toward ribs) and resists back arching",
        "antagonists": ["lower-back"],
        "stretch": "Abs are a muscle like any other — they grow best from loaded spinal flexion through a full range (slight arch at bottom to hard crunch at top), not static 5-minute planks.",
        "landmarks": {
            "sets": "8–16 sets/wk",
            "freq": "2–4×/wk",
            "reps": "10–20 reps",
            "sfr": "Weighted cable crunches, machine crunches, and strict hanging leg raises give the highest hypertrophy per minute with minimal fatigue.",
        },
        "dos": [
            "Actively round your spine (curl ribs toward pelvis on crunches; curl pelvis toward ribs on leg raises).",
            "Exhale hard as you crunch to empty the ribcage and deepen abdominal contraction.",
            "Progress weight or leverage over time (cable crunch stack, ankle weights, straighter legs) just like any other muscle.",
        ],
        "donts": [
            "Hinging at the hips with a stiff flat back on cable crunches or leg raises — turns it into a hip-flexor exercise.",
            "Pulling on the back of your neck during floor/decline crunches — strains the neck without loading the abs.",
            "Doing endless 50-rep unweighted circuits — build progressive overload in the 10–20 rep range instead.",
        ],
    },
    "obliques": {
        "attachments": "Outer lower ribs → pelvis & abdominal midline (linea alba)",
        "action": "Rotates the trunk, side-bends the torso, and resists twisting forces (anti-rotation)",
        "antagonists": ["obliques"],
        "stretch": "Cable wood chops and controlled side bends load the obliques dynamically through rotation and lateral stretch; Pallof presses build deep bracing stability.",
        "landmarks": {
            "sets": "6–12 sets/wk",
            "freq": "2–3×/wk",
            "reps": "10–20 reps",
            "sfr": "Low fatigue and fast recovery; match volume to your aesthetic goal (heavy loaded side bends can thicken the waist if overdone).",
        },
        "dos": [
            "Move smoothly from the ribcage while keeping your hips quiet and stable.",
            "Include anti-rotation work (Pallof presses, side planks) alongside controlled rotational chops.",
            "Match reps and effort equally on both left and right sides.",
        ],
        "donts": [
            "Holding a heavy dumbbell in BOTH hands during side bends — the weights cancel each other out.",
            "Yanking twists with your arms and momentum instead of rotating smoothly through the torso.",
            "Over-bending the lower back sideways under heavy loads when the spine feels compressed.",
        ],
    },
    "glutes": {
        "attachments": "Back of the pelvis & sacrum → upper back of the thigh bone (femur)",
        "action": "Extends the hip powerfully, pushes the thigh outward (abduction), and externally rotates the hip",
        "antagonists": ["quads"],
        "stretch": "Glutes get massive stretch-mediated growth from deep squats, split squats, lunges, and RDLs — pair those with shortened-peak moves like hip thrusts for complete development.",
        "landmarks": {
            "sets": "8–16 sets/wk",
            "freq": "2–4×/wk",
            "reps": "6–15 reps",
            "sfr": "Bulgarian split squats, walking lunges, RDLs, and hip thrusts cover both the stretched and peak-contracted ranges effectively.",
        },
        "dos": [
            "Train both profiles: stretched-position lifts (deep lunges, split squats, RDLs) and shortened-peak lifts (hip thrusts, bridges).",
            "Tuck your ribs slightly down and posteriorly tilt the pelvis at the top of hip thrusts for a pure glute lockout.",
            "Control the descent on lunges and split squats so the hip sinks deep into a glute stretch.",
        ],
        "donts": [
            "Hyperextending your lower back at the top of hip thrusts or kickbacks — shifts load into lumbar vertebrae instead of glutes.",
            "Bouncing off the floor or rushing the bottom of lunges and RDLs — misses peak glute tension.",
            "Relying only on banded donkey kicks — glutes are the strongest muscles in the body and need serious progressive load.",
        ],
    },
    "abductors": {
        "attachments": "Outer wing of the pelvis (ilium) → outer top of the thigh bone (gluteus medius, minimus & TFL)",
        "action": "Moves the thigh out to the side (hip abduction) and stabilizes the pelvis on single-leg stance",
        "antagonists": ["adductors"],
        "stretch": "Machine abduction and cross-body cable abduction stretch the outer hip smoothly across the midline before driving open.",
        "landmarks": {
            "sets": "6–12 direct sets/wk",
            "freq": "2–4×/wk",
            "reps": "12–25 reps",
            "sfr": "Extremely low systemic fatigue — easy to add at the end of lower-body days; single-leg work (split squats, lunges) also stimulates them heavily.",
        },
        "dos": [
            "Control the closing phase all the way back in and pause briefly at peak width when opening.",
            "Keep your pelvis level and torso steady so the outer hip does the movement.",
            "Pair direct abduction work with unilateral leg lifts (split squats, lunges) for rock-solid hip stability.",
        ],
        "donts": [
            "Swinging the legs open with momentum and letting the weight stack slam back shut.",
            "Hike-tilting the waist/lower back sideways on standing cable or banded abductions.",
            "Using such light bands that sets never approach real effort — take them close to failure.",
        ],
    },
    "adductors": {
        "attachments": "Front & bottom of the pelvis (pubis/ischium) → entire inner length of the thigh bone (femur)",
        "action": "Pulls the thighs together (hip adduction) and powerfully assists hip extension out of a deep squat",
        "antagonists": ["abductors"],
        "stretch": "Adductor magnus is massively stretched at the bottom of deep squats and on the adductor machine — start light when adding direct machine work because stretch soreness hits hard.",
        "landmarks": {
            "sets": "6–12 direct sets/wk",
            "freq": "2–3×/wk",
            "reps": "10–20 reps",
            "sfr": "The adductor machine delivers huge inner-thigh stimulus with almost zero systemic fatigue — great complement to deep squats.",
        },
        "dos": [
            "Ease into the stretched open position slowly on the adductor machine, pause a beat, then squeeze together smoothly.",
            "Squat deep with a comfortable stance width — adductor magnus contributes heavily out of the hole.",
            "Start conservatively (1–2 easy sets) if new to the adductor machine to avoid extreme soreness or groin strain.",
        ],
        "donts": [
            "Letting the machine pads yank your legs open fast under heavy load — top cause of adductor strains.",
            "Doing bouncy half-reps in the middle of the range without reaching a controlled stretch.",
            "Ignoring adductors completely — they make up a huge portion of total thigh thickness and squat power.",
        ],
    },
    "quads": {
        "attachments": "Front of pelvis (rectus femoris) & thigh bone (vasti) → kneecap & shinbone (patellar tendon)",
        "action": "Straightens the knee (knee extension); rectus femoris also flexes the hip",
        "antagonists": ["hamstrings"],
        "stretch": "Deep knee flexion (knees travelling comfortably forward over toes, hamstrings near calves) is the single biggest driver of quad hypertrophy. Pair deep squat patterns with leg extensions for rectus femoris.",
        "landmarks": {
            "sets": "10–18 sets/wk",
            "freq": "2–3×/wk",
            "reps": "6–15 reps",
            "sfr": "Hack squats, pendulum/Smith squats, leg press, and heel-elevated squats deliver massive quad tension with far less lower-back fatigue than heavy back squats alone.",
        },
        "dos": [
            "Use maximum controlled knee flexion — let your knees travel over your toes (elevate heels on plates/lifting shoes if ankles are tight).",
            "Control the descent (2–3 s) and pause briefly in the bottom instead of bouncing out of the hole.",
            "Include leg extensions in your week — squat patterns under-stimulate the rectus femoris compared to seated extensions.",
            "Pick squat variations where your quads fail before your lower back does.",
        ],
        "donts": [
            "Half-squatting with heavy ego weight — slashes quad growth dramatically compared to lighter full-depth reps.",
            "Letting your lower back curl off the pad at the bottom of the leg press ('butt wink' under sled load).",
            "Letting knees cave sharply inward (valgus collapse) under load — actively track knees over toes.",
        ],
    },
    "hamstrings": {
        "attachments": "Sitting bone (ischial tuberosity) & back of femur → below the knee on both sides of the shin",
        "action": "Extends the hip (hinging) and bends the knee (curling) — two separate functions requiring both patterns",
        "antagonists": ["quads"],
        "stretch": "Because hamstrings cross both hip and knee, hip hinges (RDLs) and SEATED leg curls (hips flexed 90°) train them at much longer muscle lengths — producing superior hypertrophy.",
        "landmarks": {
            "sets": "8–16 sets/wk",
            "freq": "2–3×/wk",
            "reps": "6–15 reps",
            "sfr": "Seated leg curls + RDLs are the gold-standard pairing. Hinges create high soreness and axial fatigue, so cap RDL sets and add extra volume via leg curls.",
        },
        "dos": [
            "Train BOTH functions every week: a hip hinge (RDL / SLDL) AND a knee flexion move (seated or lying leg curl).",
            "Favor seated leg curls often — keeping the hip bent stretches the hamstrings more and grows them faster.",
            "Stop your RDL the moment your hips stop moving backward — going lower just rounds the lower back.",
            "Control the eccentric slowly (2–3 s) to maximize stretch-mediated tension safely.",
        ],
        "donts": [
            "Turning an RDL into a squat by bending your knees more as you go down — shifts load off hamstrings onto quads.",
            "Rounding your lower back to touch the plates to the floor — transfers stretch from hamstrings to spinal discs.",
            "Letting your hips pop up off the pad during lying or seated leg curls — slacks the hamstrings and cheats the rep.",
        ],
    },
    "calves": {
        "attachments": "Back of lower femur (gastrocnemius) & shinbone (soleus) → heel via the Achilles tendon",
        "action": "Points the foot downward (plantarflexion) — straight knee loads gastrocnemius, bent knee loads soleus",
        "antagonists": ["calves"],
        "stretch": "The Achilles tendon acts like a spring — if you bounce at the bottom, elastic recoil steals the work. A 1–2 second dead pause in the deepest stretched bottom position transforms calf growth.",
        "landmarks": {
            "sets": "10–18 sets/wk",
            "freq": "2–4×/wk",
            "reps": "10–20 reps",
            "sfr": "Very low systemic fatigue; straight-knee raises (standing or leg-press calf raise) build the majority of visible calf size, with seated raises filling in the soleus.",
        },
        "dos": [
            "Pause for a full 1–2 seconds at the very bottom stretch on EVERY rep to kill Achilles tendon bounce.",
            "Drive up onto the ball of the big toe to peak height and squeeze briefly at the top.",
            "Prioritize straight-knee calf raises (standing / leg press) — gastrocnemius grows more and gives most of the calf's visual mass.",
            "Train calves early in a session if they are a priority so you don't half-heart them when exhausted.",
        ],
        "donts": [
            "Bouncing fast up and down — the Achilles tendon stores and returns the energy while the muscle barely works.",
            "Rolling onto the outer pinky-toe edge of the foot — reduces torque and risks ankle roll.",
            "Bending the knees during standing calf raises to cheat heavy stacks — slacks the gastrocnemius.",
        ],
    },
    "neck": {
        "attachments": "Sternum, collarbones & upper spine (SCM, splenius, deep flexors/extensors) → base of skull",
        "action": "Flexes, extends, side-bends, rotates the head and stabilizes the cervical spine",
        "antagonists": ["neck"],
        "stretch": "Train smoothly through comfortable, pain-free range with light controlled resistance; cervical discs and nerves respond poorly to sudden ballistic force.",
        "landmarks": {
            "sets": "6–12 sets/wk",
            "freq": "2–3×/wk",
            "reps": "12–25 reps",
            "sfr": "Very low systemic fatigue and high payoff when progressed patiently over months with strict higher-rep control.",
        },
        "dos": [
            "Use smooth, deliberate higher-rep sets (15–25 reps) or controlled 10–20 s isometric holds.",
            "Train neck flexion, extension, and lateral flexion in balance for posture and stability.",
            "Progress load in tiny increments over months and stop immediately at any sharp pinch, tingling, or dizziness.",
        ],
        "donts": [
            "Using heavy jerky reps or wrestler-style neck bridges — high risk of cervical disc injury.",
            "Cramming chin violently into chest or snapping head backward at the end range.",
            "Going to ugly technical failure where form breaks down.",
        ],
    },
}

# ------------------------------------------------------------------ 25 exercises missing cues (each <= 60 chars)
MISSING_CUES = {
    "Incline_Dumbbell_Bench_With_Palms_Facing_In": [
        "Bench 30°, blades pinched down",
        "Palms face each other throughout",
        "Lower deep beside your upper chest",
        "Press up smoothly, keep elbows tucked",
    ],
    "Bent-Arm_Dumbbell_Pullover": [
        "Upper back across bench, hips low",
        "Keep a fixed slight elbow bend",
        "Reach back to a deep rib/pec stretch",
        "Pull over chest, squeeze without swinging",
    ],
    "Dumbbell_Scaption": [
        "Raise arms 30° forward of your sides",
        "Thumbs slightly up, shoulders down",
        "Stop at shoulder height, control down",
    ],
    "Front_Cable_Raise": [
        "Stand tall, abs braced, no lean",
        "Raise smoothly to shoulder height",
        "Lower slowly, keep cable tension",
    ],
    "Kettlebell_Seated_Press": [
        "Sit tall, ribs stacked over hips",
        "Wrists straight, bell on back of forearm",
        "Press straight up, control back to rack",
    ],
    "Bent-Arm_Barbell_Pullover": [
        "Lie flat, ribs down, slight elbow bend",
        "Lower bar behind head to a lat stretch",
        "Drive elbows toward hips to pull back",
    ],
    "Weighted_Pull_Ups": [
        "Dead hang start, shoulders set down",
        "Drive elbows down, chest to bar",
        "Lower slowly — zero swinging",
    ],
    "Incline_Bench_Pull": [
        "Chest pinned to bench, feet braced",
        "Row bar up toward lower ribs",
        "Squeeze shoulder blades at the top",
        "Full shoulder stretch at the bottom",
    ],
    "Seated_Good_Mornings": [
        "Sit wide, spine neutral and braced",
        "Hinge forward from hips, not low back",
        "Stop before your low back rounds",
    ],
    "Hyperextensions_With_No_Hyperextension_Bench": [
        "Face down, ribs braced, glutes tight",
        "Lift chest and thighs a few inches",
        "Pause 1 second, lower smoothly",
    ],
    "Dip_Machine": [
        "Chest tall, shoulders pressed down",
        "Lower until elbows hit ~90°",
        "Extend smoothly without shrugging",
    ],
    "Bench_Dips": [
        "Hands on bench edge, back close to pad",
        "Stop when upper arms hit parallel",
        "Press up through triceps, shoulders down",
    ],
    "Seated_Triceps_Press": [
        "Sit tall, brace abs, elbows pointed up",
        "Lower bell deep behind your head",
        "Extend fully without flaring elbows wide",
    ],
    "Tate_Press": [
        "Elbows flared out and held fixed",
        "Lower bells down to touch your chest",
        "Press out cleanly without dropping elbows",
    ],
    "Dumbbell_Lying_Pronation": [
        "Forearm flat on bench, wrist free",
        "Hold one end of a light dumbbell",
        "Rotate palm down slowly, control back",
    ],
    "Dumbbell_Lying_Supination": [
        "Forearm flat on bench, wrist free",
        "Hold one end of a light dumbbell",
        "Rotate palm up slowly, control back",
    ],
    "Plate_Pinch": [
        "Pinch smooth plates between thumb & fingers",
        "Stand tall, shoulders packed back",
        "Hold steadily until grip nears failure",
    ],
    "Barbell_Ab_Rollout_-_On_Knees": [
        "Tuck pelvis slightly, brace hard",
        "Roll out only as far as hips stay flat",
        "Pull back by curling ribs toward pelvis",
    ],
    "Standing_Cable_Lift": [
        "Pulley low, feet planted, hips steady",
        "Rotate torso diagonally up across body",
        "Control the return — no arm yanking",
    ],
    "Landmine_180s": [
        "Arms long, abs braced, soft knees",
        "Arc bar side-to-side from the torso",
        "Pivot back foot smoothly, don't round back",
    ],
    "Pallof_Press_With_Rotation": [
        "Press handle straight out, brace core",
        "Rotate torso slowly away from stack",
        "Keep hips square, control the return",
    ],
    "Leg_Lift": [
        "Torso steady, brace abs, soft standing knee",
        "Drive heel straight back, squeeze glute",
        "Don't arch your lower back at the top",
    ],
    "Hip_Extension_with_Bands": [
        "Anchor band low, brace core upright",
        "Extend leg straight back with glute squeeze",
        "Stop before your low back arches",
    ],
    "Single-Leg_Leg_Extension": [
        "Back glued to pad, knee aligned with pivot",
        "Extend smoothly to full lockout, pause",
        "Lower slowly into deep knee bend",
    ],
    "Natural_Glute_Ham_Raise": [
        "Ankles anchored, hips straight and braced",
        "Lower torso as slowly as you can",
        "Push lightly off floor and curl back up",
    ],
}

# ------------------------------------------------------------------ Avoid / Common Mistakes (all 120 staples)
AVOID = {
    # Chest (8)
    "Barbell_Bench_Press_-_Medium_Grip": [
        "Flaring elbows to 90° — jams the front shoulder joint instead of loading the pecs.",
        "Bouncing the bar off your sternum — kills deep-stretch tension where growth peaks.",
        "Lifting your glutes off the bench or losing shoulder-blade retraction mid-set.",
    ],
    "Barbell_Incline_Bench_Press_-_Medium_Grip": [
        "Setting the bench steeper than 45° — shifts most of the load to the front delts.",
        "Touching too low near the belly instead of the upper chest/collarbone.",
        "Flaring elbows straight out wide on the descent.",
    ],
    "Dumbbell_Bench_Press": [
        "Stopping short at 90° elbows — dumbbells exist to get a deeper pec stretch than a bar.",
        "Clanging the bells together at the top — loses tension at lockout.",
        "Letting wrists collapse backward instead of stacking them over the elbows.",
    ],
    "Incline_Dumbbell_Press": [
        "Setting the bench too upright (60°+) — turns it into a front-delt press.",
        "Cutting the bottom stretch short or bouncing the bells off your shoulders.",
        "Letting shoulders roll forward at the top instead of keeping chest proud.",
    ],
    "Cable_Crossover": [
        "Turning the fly into a press by bending and straightening your elbows each rep.",
        "Using too much weight and leaning violently forward to heave the handles together.",
        "Skipping the wide stretched open position at the start of each rep.",
    ],
    "Butterfly": [
        "Letting shoulders hunch forward as handles meet — front delts steal the squeeze.",
        "Setting the seat too high or low so elbows drift far above shoulder level.",
        "Letting the stack slam between reps instead of stopping smoothly at a stretch.",
    ],
    "Dips_-_Chest_Version": [
        "Staying dead upright — shifts emphasis away from lower pecs onto triceps.",
        "Shrugging shoulders up toward your ears at the bottom of the dip.",
        "Dropping fast into the bottom without control — hard on the front shoulder capsule.",
    ],
    "Pushups": [
        "Letting hips sag toward the floor or piking them up high.",
        "Flaring elbows straight out in a 'T' shape instead of ~45°.",
        "Doing shallow half-reps without bringing your chest close to the floor.",
    ],
    # Front delts (6)
    "Standing_Military_Press": [
        "Excessive lower-back lean — turns it into an awkward incline press and stresses the spine.",
        "Pressing the bar out in front of your face instead of finishing stacked over mid-foot.",
        "Cutting depth at nose level instead of lowering smoothly to upper chest.",
    ],
    "Seated_Dumbbell_Press": [
        "Flaring elbows straight out to the sides (180°) — angle them ~30° forward for shoulder comfort.",
        "Arching the lower back off the pad to heave heavy dumbbells up.",
        "Doing mini half-reps near lockout instead of lowering to ear/shoulder level.",
    ],
    "Machine_Shoulder_Military_Press": [
        "Setting the seat too low so handles start way above your shoulders.",
        "Bouncing off the bottom stack instead of pausing gently in the stretch.",
        "Pushing your head forward or shrugging traps aggressively at the top.",
    ],
    "Arnold_Dumbbell_Press": [
        "Using too much weight and jerking through the rotation.",
        "Rotating too late so elbows flare awkwardly halfway up.",
        "Arching the low back off the bench as fatigue sets in.",
    ],
    "Front_Dumbbell_Raise": [
        "Swinging your torso backward to launch the bells up.",
        "Lifting far above shoulder height — upper traps take over and front delts lose leverage.",
        "Doing high volume on top of heavy pressing when front delts are already cooked.",
    ],
    "Dumbbell_One-Arm_Shoulder_Press": [
        "Leaning far away to the opposite side to counterbalance a too-heavy bell.",
        "Flaring the working elbow straight out behind your shoulder line.",
        "Dropping the bell quickly without eccentric control.",
    ],
    # Side delts (6)
    "Side_Lateral_Raise": [
        "Swinging hips and using momentum — skips the first half of the rep.",
        "Shrugging shoulders up toward your ears so upper traps steal the load.",
        "Tilting thumbs hard down ('pouring water') — crowds the rotator cuff.",
    ],
    "Cable_Seated_Lateral_Raise": [
        "Setting the pulley on the floor if wrist/hip height gives a smoother resistance curve.",
        "Letting the cable yank your arm back across your body without eccentric control.",
        "Shrugging the working trap up at the top of the arc.",
    ],
    "Seated_Side_Lateral_Raise": [
        "Leaning back and rocking the torso to cheat the bells upward.",
        "Bending elbows to 90° and turning the raise into a sloppy upright shrug.",
        "Dropping the weights fast instead of controlling the 2–3 s lowering.",
    ],
    "One-Arm_Incline_Lateral_Raise": [
        "Swinging the bell off your thigh with hip/shoulder jerk.",
        "Raising way past parallel where gravity drops off and traps take over.",
        "Letting the bench angle go too upright — ~45–60° keeps tension at the bottom.",
    ],
    "Upright_Barbell_Row": [
        "Using a super-narrow grip and pulling to the chin — classic shoulder impingement trigger.",
        "Letting hands rise higher than elbows (wrist flop).",
        "Swinging from the hips instead of lifting smoothly with elbows leading.",
    ],
    "One-Arm_Side_Laterals": [
        "Hanging off the upright with a limp shoulder instead of bracing the torso.",
        "Using too much weight and swinging the arm across your legs.",
        "Shrugging the trap up as the arm reaches shoulder height.",
    ],
    # Rear delts (6)
    "Reverse_Machine_Flyes": [
        "Pinching your shoulder blades hard together first — rhomboids and mid-traps steal the set.",
        "Sweeping hands too far behind your back where rear-delt leverage drops off.",
        "Shrugging shoulders up toward your ears instead of keeping them depressed.",
    ],
    "Face_Pull": [
        "Dropping elbows below hands so it turns into a sloppy row instead of external rotation.",
        "Leaning way back and using bodyweight to heave the stack.",
        "Stopping with wrists ahead of elbows — finish in a 'double biceps' pose.",
    ],
    "Reverse_Flyes": [
        "Standing too upright as you fatigue — shifts tension to upper traps.",
        "Heaving the bells up with your lower back instead of keeping the torso still.",
        "Pulling elbows tucked against your ribs (turns it into a lat/mid-back row).",
    ],
    "Cable_Rear_Delt_Fly": [
        "Pinching shoulder blades aggressively instead of sweeping the upper arm wide.",
        "Letting the cables yank your arms forward on the return.",
        "Standing off-center so left and right cables pull at different angles.",
    ],
    "Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench": [
        "Lifting your chest off the bench to swing heavier bells.",
        "Squeezing shoulder blades together rather than pushing the bells wide out to the walls.",
        "Dropping the bells fast instead of controlling the descent.",
    ],
    "Band_Pull_Apart": [
        "Shrugging shoulders up toward your ears as the band stretches.",
        "Arching your lower back and flaring your ribs to fake extra range.",
        "Snapping the band back together without controlling the eccentric.",
    ],
    # Traps (5)
    "Barbell_Shrug": [
        "Rolling your shoulders in circles — adds joint wear and zero extra trap tension.",
        "Bending your elbows to curl the bar up instead of elevating the shoulder blades.",
        "Poking your chin forward to feel like you moved farther.",
    ],
    "Dumbbell_Shrug": [
        "Bouncing half-inch reps with massive dumbbells instead of full stretch + top pause.",
        "Rolling shoulders forward/backward instead of pulling straight up.",
        "Letting dumbbells drift forward and round your upper back.",
    ],
    "Leverage_Shrug": [
        "Cutting the bottom stretch short — let the arms drop all the way down first.",
        "Rushing reps without holding a 1-second squeeze at the top.",
        "Jutting the neck forward under heavy loads.",
    ],
    "Cable_Shrugs": [
        "Using arm bend instead of pure scapular elevation.",
        "Stepping too far from the pulley so the cable pulls horizontally instead of upward.",
        "Dropping the stack rapidly without controlling the stretch.",
    ],
    "Upright_Cable_Row": [
        "Gripping too narrowly if it causes front-shoulder pinching — widen to shoulder-width.",
        "Leaning backward and using hip drive to jerk the bar up.",
        "Letting wrists curl above elbow height.",
    ],
    # Lats (7)
    "Pullups": [
        "Stopping with elbows bent at the bottom — go to a controlled dead hang for full lat stretch.",
        "Kipping, kicking legs, or craning your chin up to fake clearing the bar.",
        "Rounding shoulders forward at the top instead of pulling chest toward the bar.",
    ],
    "Chin-Up": [
        "Cutting the bottom third short — full arm extension maximizes both lat and biceps stretch.",
        "Swinging legs or jerking out of the bottom.",
        "Letting shoulders roll forward at the top instead of keeping chest proud.",
    ],
    "Wide-Grip_Lat_Pulldown": [
        "Leaning back 45° and turning a vertical pull into a horizontal momentum row.",
        "Pulling the bar behind the neck — adds shoulder stress with no extra lat growth.",
        "Cutting the top stretch short before your lats fully lengthen.",
    ],
    "Close-Grip_Front_Lat_Pulldown": [
        "Heaving backward with your lower back to initiate the pull.",
        "Pulling elbows way past your torso instead of driving them down to your hips.",
        "Letting the stack slam down or skipping the overhead stretch.",
    ],
    "Underhand_Cable_Pulldowns": [
        "Curling with your biceps while shoulders stay shrugged up — depress shoulder blades first.",
        "Swinging torso far back to move heavier weight.",
        "Stopping short of full arm extension at the top.",
    ],
    "Straight-Arm_Pulldown": [
        "Bending and extending your elbows — turns a lat isolation into a triceps pushdown.",
        "Over-arching your lower back or shrugging traps as the bar rises.",
        "Standing too close to the stack so tension vanishes in the overhead stretch.",
    ],
    "One_Arm_Lat_Pulldown": [
        "Twisting your torso hard away from the pulley to yank the handle down.",
        "Pulling the elbow behind your back instead of down toward your hip.",
        "Skipping the tall, lengthened reach at the top of each rep.",
    ],
    # Mid-back (7)
    "Bent_Over_Barbell_Row": [
        "Standing upright rep by rep — turns a row into a sloppy shrug.",
        "Rounding your lower back under load instead of staying braced in a hip hinge.",
        "Jerking the bar with hip heave and dropping it without eccentric control.",
    ],
    "Seated_Cable_Rows": [
        "Rocking far back and forth like a rowing machine — keep the torso mostly steady.",
        "Keeping shoulder blades frozen back instead of letting them stretch forward each rep.",
        "Shrugging shoulders up toward your ears as you pull to your stomach.",
    ],
    "One-Arm_Dumbbell_Row": [
        "Twisting your torso open toward the ceiling to heave the dumbbell up.",
        "Curling the dumbbell straight up to your shoulder instead of sweeping it back toward your hip.",
        "Skipping the bottom shoulder-blade stretch before starting the next rep.",
    ],
    "T-Bar_Row_with_Handle": [
        "Using huge 45 lb plates that hit your chest before you reach full contraction — use 25s when possible.",
        "Standing too upright and turning the pull into a shrug.",
        "Rounding the lower back or bouncing reps with hip momentum.",
    ],
    "Leverage_Iso_Row": [
        "Lifting your chest off the pad to lean back and cheat heavier plates.",
        "Not letting your shoulder blades glide forward into a full stretch at the front.",
        "Shrugging traps up instead of pulling elbows back cleanly.",
    ],
    "Dumbbell_Incline_Row": [
        "Lifting your chest off the incline bench to swing the dumbbells up.",
        "Dropping the weights fast instead of controlling the stretch at the bottom.",
        "Curling with wrists/biceps rather than driving elbows back.",
    ],
    "Bent_Over_Two-Dumbbell_Row": [
        "Letting your torso rise higher every rep as your lower back tires.",
        "Heaving the dumbbells with leg bounce instead of strict elbow drive.",
        "Skipping the pause at the top contraction.",
    ],
    # Lower back (5)
    "Barbell_Deadlift": [
        "Yanking the bar off the floor before pulling the slack out — instantly rounds the lower back.",
        "Letting the bar drift inches away from your shins instead of dragging close to the body.",
        "Hyperextending (leaning way back) at lockout — finish tall with glutes squeezed, ribs stacked.",
    ],
    "Hyperextensions_Back_Extensions": [
        "Swinging high past a straight body line — jams lumbar joints instead of loading muscles.",
        "Setting the pad too high on the stomach so your hips can't hinge freely.",
        "Jerking upward with momentum instead of smooth, paused reps.",
    ],
    "Rack_Pulls": [
        "Rounding the upper and lower back to heave ego weight off the pins.",
        "Bouncing the bar off the safeties between reps — reset and brace every rep.",
        "Over-arching backward at lockout.",
    ],
    "Good_Morning": [
        "Rounding the lumbar spine to get deeper — stop the instant hips stop travelling back.",
        "Placing the bar high on the neck instead of securely across the rear delts/traps.",
        "Going too heavy before mastering the hip-hinge pattern.",
    ],
    "Reverse_Hyperextension": [
        "Swinging the pendulum wildly so momentum slams your lower back into hyperextension.",
        "Lifting legs far above body level with an over-arched spine.",
        "Holding breath or rushing the lowering phase.",
    ],
    # Biceps (7)
    "Barbell_Curl": [
        "Swinging your torso back and thrusting hips to launch the bar off your thighs.",
        "Letting elbows drift far forward so front delts take over the top half.",
        "Stopping short of full elbow extension at the bottom.",
    ],
    "EZ-Bar_Curl": [
        "Using body English and hip swing to cheat the bottom half.",
        "Bending wrists inward aggressively — shifts load to forearms and irritates elbows.",
        "Dropping the bar rapidly without a 2-second lowering.",
    ],
    "Dumbbell_Alternate_Bicep_Curl": [
        "Twisting and leaning sideways on every rep to swing the working bell.",
        "Leaving palms neutral the whole time — supinate (pinky up) to fully recruit the biceps.",
        "Cutting the bottom stretch short before your arm straightens.",
    ],
    "Hammer_Curls": [
        "Swinging the dumbbells across your body with torso momentum.",
        "Letting elbows flare forward and up instead of keeping upper arms pinned.",
        "Dropping the bells fast — control the lowering to load the brachialis and brachioradialis.",
    ],
    "Incline_Dumbbell_Curl": [
        "Letting elbows swing forward as you curl — kills the stretched-shoulder advantage of the incline.",
        "Setting the bench too flat (painful anterior shoulder stretch) — 45–60° is the sweet spot.",
        "Bouncing out of the bottom instead of pausing gently at full extension.",
    ],
    "Preacher_Curl": [
        "Lifting your butt off the seat or leaning over the pad to heave the bar.",
        "Bouncing aggressively at full lockout under heavy weight — protect the distal biceps tendon with slow control.",
        "Stopping halfway down — controlled full extension is where preacher curls shine.",
    ],
    "Standing_Biceps_Cable_Curl": [
        "Leaning far backward to counterbalance the weight stack.",
        "Letting elbows swing forward to finish the rep.",
        "Letting the weight stack clank between reps — keep continuous cable tension.",
    ],
    # Triceps (7)
    "Triceps_Pushdown_-_Rope_Attachment": [
        "Leaning over the rope and using bodyweight/chest to press the stack down.",
        "Letting elbows drift forward and back — keep upper arms glued to your sides.",
        "Cutting the top bend short — let forearms rise past 90° for a full stretch.",
    ],
    "Triceps_Pushdown": [
        "Flaring elbows out wide and hunching shoulders over the bar.",
        "Using body bounce to initiate heavy reps.",
        "Stopping halfway up instead of letting the elbows bend deeply.",
    ],
    "Close-Grip_Barbell_Bench_Press": [
        "Placing hands touching together — wrecks wrists without adding extra triceps work; shoulder-width is plenty.",
        "Flaring elbows wide like a regular bench instead of keeping them tucked closer to ribs.",
        "Bouncing the bar off your chest.",
    ],
    "Dips_-_Triceps_Version": [
        "Shrugging shoulders up toward your ears at the bottom.",
        "Dropping deeper than your shoulder mobility allows — stop around parallel if front shoulders pinch.",
        "Swinging legs or rushing the descent.",
    ],
    "EZ-Bar_Skullcrusher": [
        "Flaring elbows way out to the sides so the bar drops straight to the chest.",
        "Stopping short of a deep elbow bend — lowering behind the head increases long-head stretch.",
        "Forcing through sharp elbow pain — swap to cables or dumbbells if joints complain.",
    ],
    "Triceps_Overhead_Extension_with_Rope": [
        "Flaring elbows far apart instead of keeping them pointing mostly forward.",
        "Hyperextending your lower back — stagger your stance and brace your ribs down.",
        "Cutting the deep stretch behind your head short.",
    ],
    "Standing_Dumbbell_Triceps_Extension": [
        "Over-arching your lower back as the dumbbell drops behind your head.",
        "Flaring elbows wide out to the walls instead of keeping them fairly narrow.",
        "Doing shallow half-reps near the top instead of sinking into a deep triceps stretch.",
    ],
    # Forearms (5)
    "Palms-Up_Barbell_Wrist_Curl_Over_A_Bench": [
        "Bouncing the bar at the bottom of the wrist stretch — irritates wrist tendons.",
        "Lifting your forearms off the bench to cheat with your biceps.",
        "Rushing reps instead of letting the bar roll smoothly into the fingers and curling up.",
    ],
    "Palms-Down_Wrist_Curl_Over_A_Bench": [
        "Using too much weight — wrist extensors are much weaker than flexors.",
        "Jerking the bar upward with elbow bend instead of isolating wrist extension.",
        "Dropping the bar fast without eccentric control.",
    ],
    "Reverse_Barbell_Curl": [
        "Letting wrists bend backward under load — keep knuckles neutral/firm.",
        "Swinging your torso to launch the bar up.",
        "Flaring elbows out wide instead of keeping them tucked at your sides.",
    ],
    "Seated_Dumbbell_Palms-Up_Wrist_Curl": [
        "Letting forearms lift off your thighs during the curl.",
        "Bouncing at the stretched bottom position.",
        "Using partial range instead of a full slow curl and stretch.",
    ],
    "Finger_Curls": [
        "Letting the bar slip out of control onto the tips of your fingers.",
        "Turning it into a bicep curl by bending your elbows.",
        "Rushing reps without squeezing fully into the palm at the top.",
    ],
    # Abs (7)
    "Cable_Crunch": [
        "Hinging at the hips with a stiff flat back — you MUST actively round/curl your spine.",
        "Sitting your hips back toward your heels as you pull — keep hips stacked directly over knees.",
        "Pulling the rope down with your arms instead of locking hands to your head/temples.",
    ],
    "Hanging_Leg_Raise": [
        "Only swinging legs to 90° with a flat lower back — that's mostly hip flexors; curl your pelvis UP.",
        "Swinging back and forth on the bar using momentum.",
        "Dropping legs rapidly without controlling the lowering.",
    ],
    "Knee_Hip_Raise_On_Parallel_Bars": [
        "Keeping your lower back glued flat to the pad — curl your tailbone off the pad at the top.",
        "Swinging your legs out of the bottom to build momentum.",
        "Letting shoulders shrug up toward your ears while supported on the pads.",
    ],
    "Ab_Roller": [
        "Letting your lower back sag/arch as you roll out — stop before your pelvis tilts forward.",
        "Pulling back by sitting your butt straight onto your heels with stiff abs.",
        "Rolling out too fast without tension in the lats and abs.",
    ],
    "Plank": [
        "Letting hips sag toward the floor (loads the lumbar spine) or piking hips high.",
        "Holding passively for 3+ minutes instead of squeezing glutes & abs hard or progressing to loaded ab work.",
        "Holding your breath instead of steady braced breathing.",
    ],
    "Ab_Crunch_Machine": [
        "Pulling down hard with your arms/shoulders instead of curling ribs toward pelvis.",
        "Bouncing the stack at the bottom instead of pausing gently in a slight torso stretch.",
        "Rushing partial reps with too much weight.",
    ],
    "Decline_Crunch": [
        "Yanking on the back of your head/neck with interlaced fingers.",
        "Sitting all the way upright with a rigid back — focus on spinal flexion.",
        "Dropping flat onto the pad between reps instead of keeping tension.",
    ],
    # Obliques (7)
    "Standing_Cable_Wood_Chop": [
        "Bending and pulling with your arms instead of keeping arms long and rotating through the torso.",
        "Letting the weight stack yank you back rapidly on the return.",
        "Twisting the knees violently — let the back foot pivot smoothly if needed.",
    ],
    "Pallof_Press": [
        "Letting the cable pull your hands off center or twist your ribcage.",
        "Shrugging shoulders up as you press the handle out.",
        "Rushing the press instead of holding a steady 1–2 second brace at full arm extension.",
    ],
    "Russian_Twist": [
        "Just tapping your hands side to side while your torso faces straight ahead.",
        "Rounding the lower back heavily while slumping down.",
        "Moving too fast with momentum instead of controlled ribcage rotation.",
    ],
    "One-Arm_High-Pulley_Cable_Side_Bends": [
        "Leaning forward or twisting instead of bending cleanly sideways.",
        "Pulling the handle down with your arm/lat instead of side-crunching the waist.",
        "Using too much weight so range of motion shrinks to a twitch.",
    ],
    "Dumbbell_Side_Bend": [
        "Holding a dumbbell in BOTH hands — they counterbalance each other and cancel the work.",
        "Twisting or leaning forward as you lower the bell.",
        "Dropping quickly into the side stretch without control.",
    ],
    "Side_Bridge": [
        "Letting your bottom hip sag toward the floor.",
        "Rolling your top shoulder forward or backward so the torso twists.",
        "Collapsing into the supporting shoulder instead of pushing the floor away.",
    ],
    "Decline_Oblique_Crunch": [
        "Pulling your head sideways with your hands.",
        "Twisting violently from the lower back instead of curling shoulder toward opposite hip.",
        "Using momentum to bounce off the bench.",
    ],
    # Glutes (6)
    "Barbell_Hip_Thrust": [
        "Over-arching your lower back at the top — keep ribs tucked down and eyes forward.",
        "Setting feet too close (quads take over) or too far (hamstrings cramp) — aim for vertical shins at top.",
        "Dropping the bar fast without pausing a full beat at peak glute lockout.",
    ],
    "Barbell_Glute_Bridge": [
        "Hyperextending the low back instead of squeezing glutes into a posterior pelvic tilt.",
        "Pushing through your toes instead of driving evenly through mid-foot/heels.",
        "Rushing reps without holding the top squeeze.",
    ],
    "Pull_Through": [
        "Squatting down with bent knees instead of pushing hips straight back in a hinge.",
        "Pulling the rope forward with your arms and shoulders instead of snapping hips through.",
        "Leaning far backward at lockout.",
    ],
    "One-Legged_Cable_Kickback": [
        "Swinging the leg high by arching your lower back — stop as soon as the glute peaks.",
        "Twisting the pelvis open sideways instead of keeping hips square to the stack.",
        "Using heavy weight that turns it into a full-body heave.",
    ],
    "Single_Leg_Glute_Bridge": [
        "Letting the unsupported hip drop sideways instead of keeping the pelvis level.",
        "Hyperextending the lower back to fake extra height.",
        "Pushing off the heel so far out that hamstrings do all the work.",
    ],
    "Glute_Kickback": [
        "Swinging the heel way up toward the ceiling by collapsing the lower back.",
        "Rotating the working hip open to the side.",
        "Rushing 30 effortless reps instead of pausing hard at peak contraction.",
    ],
    # Quads (8)
    "Barbell_Squat": [
        "Cutting depth above parallel — deep knee flexion is what drives quad hypertrophy.",
        "Letting hips shoot up faster than your chest out of the hole ('good-morning squat').",
        "Letting knees collapse inward or heels lift off the floor.",
    ],
    "Front_Barbell_Squat": [
        "Letting elbows drop on the descent — dumps the bar forward and rounds the upper back.",
        "Cutting depth short because of ankle tightness — elevate heels on plates or lifting shoes.",
        "Letting the bar rest in the fingers without locking it onto the front delts.",
    ],
    "Leg_Press": [
        "Letting your lower back and hips peel off the seat pad at the bottom under heavy load.",
        "Doing shallow 3-inch ego reps with ten plates instead of deep, controlled full-range reps.",
        "Hyper-locking knees violently at the top — stop just shy of harsh joint snap.",
    ],
    "Hack_Squat": [
        "Letting heels lift off the footplate — adjust feet slightly higher or use heel support.",
        "Bouncing off the bottom stops instead of lowering slowly and pausing briefly.",
        "Letting knees cave inward as you drive up.",
    ],
    "Leg_Extensions": [
        "Swinging the pad up with momentum and skipping the 1-second squeeze at full lockout.",
        "Letting your hips lift off the seat — pull yourself down using the side handles.",
        "Misaligning your knee joint with the machine's pivot point.",
    ],
    "Goblet_Squat": [
        "Holding the weight far out from your chest so your lower back rounds forward.",
        "Cutting depth early instead of sinking elbows neatly between your knees.",
        "Letting heels pop off the ground at the bottom.",
    ],
    "Split_Squat_with_Dumbbells": [
        "Pushing off the back foot instead of keeping ~85% of your weight on the front leg.",
        "Setting the back foot on a bench that's way too high — forces lower-back arching.",
        "Bouncing the back knee off the floor instead of controlling the deep bottom stretch.",
    ],
    "Barbell_Walking_Lunge": [
        "Walking on a tightrope (feet in one line) — keep hip-width tracks for balance.",
        "Slamming the back knee hard into the floor.",
        "Letting the front knee cave inward as you drive up.",
    ],
    # Hamstrings (6)
    "Romanian_Deadlift": [
        "Bending your knees more as you lower — turns a hamstring hinge into a squat.",
        "Rounding your lower back to chase floor touch — stop as soon as your hips stop pushing back.",
        "Letting the bar drift forward away from your thighs instead of keeping it grazing your legs.",
    ],
    "Lying_Leg_Curls": [
        "Letting your hips pop up off the bench as you curl — slacks the hamstrings immediately.",
        "Jerking the pad off the bottom with momentum instead of smooth control.",
        "Cutting the bottom stretch short before your legs straighten.",
    ],
    "Seated_Leg_Curl": [
        "Leaving the thigh pad loose so your hips lift up during the curl — lock yourself in tight.",
        "Bouncing out of the top stretched position instead of controlling the eccentric.",
        "Stopping short of full knee flexion at the bottom squeeze.",
    ],
    "Stiff-Legged_Dumbbell_Deadlift": [
        "Locking knees completely rigid if it forces your lower back to round — keep a tiny soft knee.",
        "Letting dumbbells swing out in front of your shins.",
        "Over-arching backward at the top instead of finishing tall with glutes tight.",
    ],
    "Glute_Ham_Raise": [
        "Breaking at the hips (piking your butt back) to make the rep easier — keep torso-to-thighs straight.",
        "Dropping uncontrolled into the bottom instead of resisting the lowering.",
        "Setting the footplate too close or far so knees sit awkwardly on the pad.",
    ],
    "Standing_Leg_Curl": [
        "Leaning forward or hiking the hip up as you curl the pad.",
        "Swinging the shin up with momentum.",
        "Dropping the weight quickly without controlling the stretched lowering.",
    ],
    # Adductors (3)
    "Thigh_Adductor": [
        "Letting heavy stacks yank your legs open fast — biggest cause of groin strains.",
        "Doing bouncy partial reps without pausing gently in the controlled stretch.",
        "Lifting hips off the pad to squeeze heavier weight together.",
    ],
    "Cable_Hip_Adduction": [
        "Leaning your torso sideways to swing the leg across.",
        "Letting the stack yank the leg outward without eccentric control.",
        "Twisting the working foot/hip open instead of keeping toes pointing forward.",
    ],
    "Plie_Dumbbell_Squat": [
        "Letting knees cave inward instead of actively pushing them out in line with toes.",
        "Leaning way forward so the dumbbell hits the floor before thighs reach depth.",
        "Turning toes out wider than your hips can actually track.",
    ],
    # Abductors (3)
    "Thigh_Abductor": [
        "Swinging knees open with momentum and slamming the weight stack shut.",
        "Rocking torso wildly back and forth on every rep.",
        "Skipping the brief pause at peak outward squeeze.",
    ],
    "Monster_Walk": [
        "Standing straight-legged and waddling side-to-side with your torso.",
        "Letting your knees collapse inward against the band tension.",
        "Stepping feet completely together so the band goes slack.",
    ],
    "Band_Hip_Adductions": [
        "Leaning your torso away from the working leg to fake extra range.",
        "Rotating toes outward so hip flexors take over from glute medius.",
        "Snapping the leg back in without controlling the return.",
    ],
    # Calves (6)
    "Standing_Calf_Raises": [
        "Bouncing out of the bottom — the Achilles tendon steals the tension; pause 1–2 s in the stretch.",
        "Bending your knees during the set — slacks the gastrocnemius.",
        "Rolling onto the outer edge of your feet instead of pushing through the ball of the big toe.",
    ],
    "Seated_Calf_Raise": [
        "Bouncing fast with heavy plates — pause a full beat in the deep bottom stretch.",
        "Cutting the top peak contraction short.",
        "Letting knees flare outward instead of keeping ankles aligned.",
    ],
    "Calf_Press_On_The_Leg_Press_Machine": [
        "Letting your feet slip off the bottom edge — keep the full ball of the foot firmly planted.",
        "Bending and extending your knees instead of moving purely through the ankle.",
        "Bouncing off the stretch instead of pausing 1–2 s at the bottom.",
    ],
    "Standing_Dumbbell_Calf_Raise": [
        "Training flat on the floor with no deficit — stand on a step/block for a deep bottom stretch.",
        "Bouncing fast without pausing at the bottom.",
        "Rolling onto the outer toes as you fatigue.",
    ],
    "Standing_Barbell_Calf_Raise": [
        "Losing balance and rushing reps — keep feet steady on a stable block or rack pins.",
        "Bending the knees to heave heavy weight upward.",
        "Skipping the bottom stretch pause.",
    ],
    "Dumbbell_Seated_One-Leg_Calf_Raise": [
        "Bouncing off the bottom stretch without a pause.",
        "Letting the dumbbell slide back toward the hip instead of sitting directly over the knee.",
        "Rushing the lowering phase.",
    ],
    # Neck (5)
    "Lying_Face_Down_Plate_Neck_Resistance": [
        "Jerking the plate upward or going heavy too soon — cervical spine needs slow, light control.",
        "Letting the plate slip without holding it securely on a folded towel.",
        "Pushing through any pinching, numbness, or sharp pain.",
    ],
    "Lying_Face_Up_Plate_Neck_Resistance": [
        "Snapping the head backward into hyperextension at the bottom.",
        "Using jerky momentum or lifting your upper back off the bench.",
        "Jumping weight aggressively instead of small, patient progression.",
    ],
    "Seated_Head_Harness_Neck_Resistance": [
        "Loading heavy plates and jerking through big swings — keep range smooth and controlled.",
        "Rounding your thoracic spine to cheat the movement.",
        "Training through any tingling or neck pinching.",
    ],
    "Isometric_Neck_Exercise_-_Front_And_Back": [
        "Going from 0 to 100% force instantly — ramp tension up and down gradually.",
        "Holding your breath and spiking blood pressure — breathe steadily throughout.",
        "Letting the head actually jerk or move under hand pressure.",
    ],
    "Isometric_Neck_Exercise_-_Sides": [
        "Shrugging the shoulder up toward the ear instead of pushing purely with the neck.",
        "Applying sudden jerky force instead of a smooth ramp.",
        "Pushing through any sharp lateral pinch.",
    ],
}

# Family-level common mistakes for non-staple exercises (regex on id; first match wins).
FAMILY_AVOID_RULES = [
    (r"Leg_Curl|Lying_Leg|Glute_Ham", [
        "Letting hips lift off the pad — slacks the hamstrings and cheats the rep.",
        "Swinging the weight up with momentum instead of slow eccentric control.",
    ]),
    (r"Leg_Extension", [
        "Swinging the pad up with momentum and skipping the top pause.",
        "Letting hips lift off the seat — grip the side handles tight.",
    ]),
    (r"Wrist|Finger_Curl|Pronation|Supination|Pinch", [
        "Bouncing at the bottom stretch — irritates wrist tendons.",
        "Lifting forearms off the bench or swinging with the elbows.",
    ]),
    (r"Hammer.*Curl|Curl.*Hammer|Reverse.*Curl", [
        "Swinging your torso back to launch the weight up.",
        "Letting elbows drift forward or dropping the weight fast.",
    ]),
    (r"Preacher|Spider|Concentration", [
        "Bouncing violently at the fully extended bottom under heavy load.",
        "Lifting torso/butt off the pad to cheat the curl.",
    ]),
    (r"Curl", [
        "Swinging hips and kicking elbows forward — shifts tension to front delts.",
        "Cutting the bottom extension short before the biceps lengthen.",
    ]),
    (r"Pushdown", [
        "Leaning over the handle and pressing down with chest/bodyweight.",
        "Letting elbows flare out or drift forward during the set.",
    ]),
    (r"Skull|Triceps_Ext|Tricep_Ext|Overhead.*Triceps|Triceps.*Extension|Triceps_Press|Tate_Press", [
        "Flaring elbows wide apart instead of keeping upper arms steady.",
        "Cutting the deep stretched bend short or pushing through sharp elbow pain.",
    ]),
    (r"Tricep.*Kickback", [
        "Swinging the dumbbell back with momentum instead of holding the upper arm parallel.",
        "Dropping the elbow below torso height as you fatigue.",
    ]),
    (r"Dip", [
        "Shrugging shoulders up toward your ears at the bottom of the rep.",
        "Dropping deeper than pain-free shoulder mobility allows.",
    ]),
    (r"Lateral_Raise|Side_Lateral|Laterals|Scaption", [
        "Swinging hips or shrugging traps up — use strict, lighter reps.",
        "Dropping weights fast instead of controlling the 2–3 s lowering.",
    ]),
    (r"Front.*Raise", [
        "Leaning back and swinging the weight upward with torso momentum.",
        "Raising far above shoulder height where traps take over.",
    ]),
    (r"Shoulder_Press|Military_Press|Seated_Press|Dumbbell_Press|Kettlebell_Seated_Press|Overhead.*Press", [
        "Over-arching the lower back to heave heavy weight overhead.",
        "Flaring elbows straight out behind shoulder line or cutting depth short.",
    ]),
    (r"Rear_Delt|Rear-Delt|Reverse_Fl|Reverse_Machine|Rear_Lateral|Pull_Apart", [
        "Pinching shoulder blades hard together so rhomboids steal the work.",
        "Using too much weight and jerking with the lower back.",
    ]),
    (r"Upright", [
        "Pulling too narrowly or too high if front shoulders pinch.",
        "Swinging from the hips instead of lifting smoothly with elbows leading.",
    ]),
    (r"Bench_Press|Chest_Press|Incline_Press|Decline_Press|Smith_Machine_Incline|Incline_Dumbbell_Bench", [
        "Flaring elbows straight out at 90° — increases front-shoulder stress.",
        "Bouncing off the chest or cutting the deep bottom stretch short.",
    ]),
    (r"Fl(y|ye|yes)\b|Crossover", [
        "Bending and pressing the elbows instead of keeping a fixed arc.",
        "Letting shoulders roll forward at peak squeeze instead of keeping chest proud.",
    ]),
    (r"Push-?Up", [
        "Letting hips sag or flaring elbows straight out to 90°.",
        "Cutting depth short before chest approaches the floor.",
    ]),
    (r"Pullover", [
        "Bending and extending elbows like a skullcrusher instead of holding a fixed arc.",
        "Flaring ribs and hyperextending the lower back during the overhead reach.",
    ]),
    (r"Row|Bench_Pull", [
        "Heaving with hips/lower back or standing more upright each rep.",
        "Keeping shoulder blades frozen back instead of stretching forward at the bottom.",
    ]),
    (r"Pulldown|Pull[-_]?Up|Chin", [
        "Swinging backward or kipping legs instead of smooth vertical pulling.",
        "Cutting the top overhead stretch short before lats fully lengthen.",
    ]),
    (r"Shrug", [
        "Rolling shoulders in circles — adds joint wear and zero extra tension.",
        "Doing bouncy half-inch reps without a full stretch and top pause.",
    ]),
    (r"Lunge|Split_Squat|Step", [
        "Letting the front knee cave inward or slamming the back knee down.",
        "Pushing mainly off the back leg instead of loading the front leg.",
    ]),
    (r"Squat|Leg_Press", [
        "Cutting depth short — deep knee flexion drives quad and glute growth.",
        "Letting knees cave inward or lower back round off the pad at the bottom.",
    ]),
    (r"Deadlift|Good_Morning|Hyperextension|Back_Extension", [
        "Rounding the lower back under load or jerking before bracing.",
        "Hyperextending backward past neutral at the top lockout.",
    ]),
    (r"Calf|Calves", [
        "Bouncing out of the bottom — pause 1–2 s in the stretch to kill tendon recoil.",
        "Rolling onto the outer edge of the feet or rushing partial reps.",
    ]),
    (r"Crunch|Sit-Up|Leg_Raise|Rollout|Ab_|Plank", [
        "Hinging with a rigid back instead of actively curling spine/pelvis (or letting hips sag on rollouts).",
        "Pulling on the neck or using fast swinging momentum.",
    ]),
    (r"Twist|Side_Bend|Chop|Lift|Landmine|Pallof", [
        "Yanking with arms and momentum instead of controlled core bracing/rotation.",
        "Twisting knees or collapsing posture under too much load.",
    ]),
    (r"Hip_Thrust|Bridge|Kickback|Hip_Extension|Leg_Lift", [
        "Over-arching the lower back at peak lockout instead of squeezing glutes with ribs down.",
        "Rushing reps without pausing briefly at full hip extension.",
    ]),
    (r"Adduct|Abduct", [
        "Letting the weight yank your legs fast into the stretched position.",
        "Swinging torso or rushing reps without a brief squeeze.",
    ]),
]
