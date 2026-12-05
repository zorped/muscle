"""Hand-curated tables for build_data.py.

Everything judgement-based lives here: which source exercises to keep, which
are staples (with hand-written muscles + cues), and per-exercise overrides.
"""
import re

MUSCLES = ["chest", "front-delts", "side-delts", "rear-delts", "traps", "lats", "mid-back",
           "lower-back", "biceps", "triceps", "forearms", "abs", "obliques", "glutes", "quads",
           "hamstrings", "adductors", "abductors", "calves", "neck"]

# ---------------------------------------------------------------- selection
SOURCE_CATEGORIES = {"strength", "powerlifting"}
SOURCE_EQUIPMENT = {"barbell", "dumbbell", "cable", "machine", "body only", "e-z curl bar",
                    "kettlebells", "bands"}

# Name patterns that are never wanted (olympic lifts, ballistic work, powerlifting
# accommodating-resistance variants, odd implements, redundant gimmicks).
DROP_RE = re.compile(
    r"Clean|Snatch|Jerk|Windmill|Turkish|Chains|Bands?\b|Jump|Sprint|Plate_Movers|Speed|Pin_Press|"
    r"Board_Press|Guillotine|Iron_Cross|Bent_Press|Hang_|Pirate|Halo|Figure_8|Pass_Between|Car_Drivers|"
    r"Wind_Sprints|Bottoms|Butt-Ups|Air_Bike|Landmine|Plyo|Thruster|Swing|Sumo_High|Anti-Gravity|"
    r"Power_Partials|Behind_The_Neck|Behind_Neck|Jefferson|Zercher|Hack_Squat$|Reverse_Band|"
    r"Kettlebell_Pistol|One-Arm_Kettlebell|Alternating_Kettlebell|Bradford|Cuban|Spell_Caster|"
    r"Spider_Crawl|Cocoons|Frog|Janda|Gorilla|Judo|Bosu|Dead_Bug|Heel_Touch|Elbow_to_Knee|Alternate_Heel|"
    r"Isometric_Wipers|Clock|Otis|Close-Grip_Push-Up_off|Body-Up|Body_Tricep|Standing_Towel|"
    r"Weighted_Sissy|Neck_Press|Squat_Jerk|Chair_Squat|Hip_Flexion|Lunge_Pass|Lunge_Sprint|"
    r"Push_Up_to_Side|Sled|Balance|Battling|Rocking", re.I)

# Kept even though DROP_RE (or the equipment/category filter) would remove them.
FORCE_KEEP = {
    "Hack_Squat", "Landmine_180s", "Band_Pull_Apart", "Monster_Walk", "Band_Hip_Adductions",
    "Lateral_Raise_-_With_Bands", "Hip_Extension_with_Bands", "Band_Assisted_Pull-Up", "One-Arm_Kettlebell_Row",
}

# Source entries with equipment 'other' / null that are real gym movements: id -> equipment
EXTRAS = {
    "Hyperextensions_Back_Extensions": "bodyweight",
    "Dips_-_Chest_Version": "bodyweight",
    "Weighted_Pull_Ups": "bodyweight",
    "Band_Assisted_Pull-Up": "bands",
    "Inverted_Row": "bodyweight",
    "Bodyweight_Walking_Lunge": "bodyweight",
    "Decline_Push-Up": "bodyweight",
    "Ab_Roller": "other",
    "Knee_Hip_Raise_On_Parallel_Bars": "bodyweight",
    "Trap_Bar_Deadlift": "barbell",
    "Lying_Face_Down_Plate_Neck_Resistance": "other",
    "Lying_Face_Up_Plate_Neck_Resistance": "other",
    "Seated_Head_Harness_Neck_Resistance": "other",
    "Plate_Pinch": "other",
    "Wrist_Roller": "other",
    "Scapular_Pull-Up": "bodyweight",
}

EXCLUDE = set("""
3_4_Sit-Up Barbell_Ab_Rollout Barbell_Rollout_from_Bench Bent-Knee_Hip_Raise Cable_Seated_Crunch
Cross-Body_Crunch Crunch_-_Hands_Overhead Crunch_-_Legs_On_Exercise_Ball Decline_Reverse_Crunch
Flat_Bench_Leg_Pull-In Hanging_Pike Jackknife_Sit-Up Leg_Pull-In Press_Sit-Up Seated_Flat_Bench_Leg_Pull-In
Seated_Leg_Tucks Smith_Machine_Hip_Raise Standing_Rope_Crunch Tuck_Crunch Side_Jackknife
Oblique_Crunches_-_On_The_Floor
Alternate_Hammer_Curl Alternate_Incline_Dumbbell_Curl Barbell_Curls_Lying_Against_An_Incline
Close-Grip_Standing_Barbell_Curl Dumbbell_Prone_Incline_Curl Flexor_Incline_Dumbbell_Curls
Incline_Hammer_Curls Incline_Inner_Biceps_Curl Lying_Close-Grip_Bar_Curl_On_High_Pulley
Lying_High_Bench_Barbell_Curl Lying_Supine_Dumbbell_Curl Preacher_Hammer_Dumbbell_Curl
Seated_Close-Grip_Concentration_Barbell_Curl Seated_Dumbbell_Curl Seated_Dumbbell_Inner_Biceps_Curl
Standing_Concentration_Curl Standing_Inner-Biceps_Curl Standing_One-Arm_Dumbbell_Curl_Over_Incline_Bench
Two-Arm_Dumbbell_Preacher_Curl Zottman_Preacher_Curl Reverse_Barbell_Preacher_Curls
Alternating_Deltoid_Raise Alternating_Cable_Shoulder_Press Barbell_Incline_Shoulder_Raise
Cable_Internal_Rotation Double_Kettlebell_Push_Press Dumbbell_Incline_Shoulder_Raise
Dumbbell_Lying_One-Arm_Rear_Lateral_Raise Dumbbell_One-Arm_Upright_Row Dumbbell_Raise External_Rotation
External_Rotation_with_Cable Front_Incline_Dumbbell_Raise Front_Two-Dumbbell_Raise Handstand_Push-Ups
Kettlebell_Arnold_Press Kettlebell_Seesaw_Press Kettlebell_Overhead_Triceps_Extension Low_Pulley_Row_To_Neck
Lying_Rear_Delt_Raise Reverse_Flyes_With_External_Rotation See-Saw_Press_Alternating_Side_Press
Side_Laterals_to_Front_Raise Single-Arm_Linear_Jammer Single_Dumbbell_Raise Smith_Incline_Shoulder_Raise
Smith_Machine_One-Arm_Upright_Row Standing_Alternating_Dumbbell_Press
Standing_Dumbbell_Straight-Arm_Front_Delt_Raise_Above_Head Standing_Front_Barbell_Raise_Over_Head
Standing_Low-Pulley_Deltoid_Raise Standing_Palm-In_One-Arm_Dumbbell_Press Standing_Palms-In_Dumbbell_Press
Straight_Raises_on_Incline_Bench Two-Arm_Kettlebell_Military_Press Seated_Cable_Shoulder_Press
Alternating_Floor_Press Around_The_Worlds Bodyweight_Flyes Decline_Smith_Press Front_Raise_And_Pullover
Hammer_Grip_Incline_DB_Bench_Press Incline_Dumbbell_Flyes_-_With_A_Twist Incline_Push-Up_Medium
Incline_Push-Up_Reverse_Grip Incline_Push-Up_Wide Leg-Over_Floor_Press Leverage_Decline_Chest_Press
One-Arm_Flat_Bench_Dumbbell_Flye One_Arm_Dumbbell_Bench_Press Push-Up_Wide Pushups_Close_and_Wide_Hand_Positions
Single-Arm_Cable_Crossover Single-Arm_Push-Up Smith_Machine_Decline_Press
Straight-Arm_Dumbbell_Pullover Wide-Grip_Decline_Barbell_Bench_Press Wide-Grip_Decline_Barbell_Pullover
Alternating_Renegade_Row Bent_Over_One-Arm_Long_Bar_Row Bent_Over_Two-Arm_Long_Bar_Row
Bent_Over_Two-Dumbbell_Row_With_Palms_In Lying_Cambered_Barbell_Row Middle_Back_Shrug One-Arm_Long_Bar_Row
Straight_Bar_Bench_Mid_Rows Two-Arm_Kettlebell_Row
Band_Good_Morning Band_Good_Morning_Pull_Through Good_Morning_off_Pins Hanging_Bar_Good_Morning
Kettlebell_One-Legged_Deadlift Stiff_Leg_Barbell_Good_Morning
Band_Skull_Crusher Bench_Press_-_Powerlifting Cable_Incline_Triceps_Extension Cable_Lying_Triceps_Extension
Cable_Rope_Overhead_Triceps_Extension Close-Grip_Dumbbell_Press Close-Grip_EZ-Bar_Press
Decline_Close-Grip_Bench_To_Skull_Crusher Decline_Dumbbell_Triceps_Extension Decline_EZ_Bar_Triceps_Extension
Dumbbell_Floor_Press Dumbbell_Tricep_Extension_-Pronated_Grip Floor_Press Incline_Barbell_Triceps_Extension
Incline_Push-Up_Close-Grip JM_Press Kneeling_Cable_Triceps_Extension
Low_Cable_Triceps_Extension Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head
Lying_Close-Grip_Barbell_Triceps_Press_To_Chin Lying_Triceps_Press One_Arm_Floor_Press
One_Arm_Pronated_Dumbbell_Triceps_Extension One_Arm_Supinated_Dumbbell_Triceps_Extension
Reverse_Triceps_Bench_Press Seated_Bent-Over_One-Arm_Dumbbell_Triceps_Extension
Seated_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension Smith_Machine_Close-Grip_Bench_Press
Standing_Bent-Over_One-Arm_Dumbbell_Triceps_Extension Standing_Bent-Over_Two-Arm_Dumbbell_Triceps_Extension
Standing_Low-Pulley_One-Arm_Triceps_Extension Standing_One-Arm_Dumbbell_Triceps_Extension
Barbell_Full_Squat Barbell_Squat_To_A_Bench Barbell_Step_Ups Cable_Deadlifts Dumbbell_Squat_To_A_Bench
Elevated_Back_Lunge Front_Barbell_Squat_To_A_Bench Front_Squats_With_Two_Kettlebells Leverage_Deadlift
Lying_Machine_Squat Narrow_Stance_Hack_Squats Narrow_Stance_Squats One-Arm_Overhead_Kettlebell_Squats
One-Arm_Side_Deadlift One_Leg_Barbell_Squat Smith_Machine_Leg_Press Smith_Machine_Pistol_Squat
Flutter_Kicks Kneeling_Squat Calf_Raise_On_A_Dumbbell Smith_Machine_Reverse_Calf_Raises
Cable_Incline_Pushdown Elevated_Cable_Rows Full_Range-Of-Motion_Lat_Pulldown Kneeling_Single-Arm_High_Pulley_Row
Rope_Straight-Arm_Pulldown Shotgun_Row V-Bar_Pullup Wide-Grip_Rear_Pull-Up
Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench
Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl
Seated_Palm-Up_Barbell_Wrist_Curl Seated_Palms-Down_Barbell_Wrist_Curl
Seated_Two-Arm_Palms-Up_Low-Pulley_Wrist_Curl Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl
""".split())

# ---------------------------------------------------------------- overrides
# id -> dict of any of: name, primary, secondary, equipment, type, level, prescription
# (applied on top of rules; staples take their muscles from STAPLES below).
OVR = {
    # source labels these as shoulders/biceps/quads etc. but anatomy says otherwise
    "Barbell_Shoulder_Press": {"name": "Seated Barbell Shoulder Press"},
    "Seated_Barbell_Military_Press": {"name": "Seated Barbell Military Press"},
    "Standing_Military_Press": {"name": "Standing Barbell Overhead Press"},
    "Dumbbell_Scaption": {"name": "Dumbbell Scaption", "primary": ["front-delts"], "secondary": ["side-delts", "traps"]},
    "Upright_Barbell_Row": {"name": "Barbell Upright Row", "primary": ["side-delts", "traps"], "secondary": ["front-delts", "biceps"]},
    "Standing_Dumbbell_Upright_Row": {"name": "Dumbbell Upright Row", "primary": ["side-delts", "traps"], "secondary": ["front-delts", "biceps"]},
    "Upright_Cable_Row": {"name": "Cable Upright Row", "primary": ["traps", "side-delts"], "secondary": ["front-delts", "biceps"]},
    "Smith_Machine_Upright_Row": {"name": "Smith Machine Upright Row", "primary": ["traps", "side-delts"], "secondary": ["front-delts", "biceps"]},
    "Bent_Over_Low-Pulley_Side_Lateral": {"name": "Bent-Over Low-Pulley Rear Delt Raise", "primary": ["rear-delts"], "secondary": ["mid-back", "traps"]},
    "Barbell_Rear_Delt_Row": {"primary": ["rear-delts"], "secondary": ["mid-back", "biceps", "lats"]},
    "Cable_Rope_Rear-Delt_Rows": {"primary": ["rear-delts"], "secondary": ["mid-back", "biceps"]},
    "Face_Pull": {"type": "isolation", "primary": ["rear-delts"], "secondary": ["traps", "mid-back"]},
    "Band_Pull_Apart": {"name": "Band Pull-Apart", "primary": ["rear-delts"], "secondary": ["mid-back", "traps"]},
    "Cable_Seated_Lateral_Raise": {"name": "Cable Lateral Raise", "primary": ["side-delts"], "secondary": ["traps"]},
    "Lateral_Raise_-_With_Bands": {"name": "Band Lateral Raise", "primary": ["side-delts"], "secondary": []},
    "Front_Cable_Raise": {"primary": ["front-delts"], "secondary": ["side-delts", "chest"]},
    "Front_Dumbbell_Raise": {"primary": ["front-delts"], "secondary": ["side-delts", "chest"]},
    "Butterfly": {"name": "Pec Deck Fly", "primary": ["chest"], "secondary": ["front-delts"]},
    "Bent-Arm_Dumbbell_Pullover": {"name": "Dumbbell Pullover", "primary": ["chest"], "secondary": ["lats", "triceps"]},
    "Bent-Arm_Barbell_Pullover": {"name": "Bent-Arm Barbell Pullover", "primary": ["lats"], "secondary": ["chest", "triceps"]},
    "Incline_Push-Up": {"name": "Incline Push-Up"},
    "Dips_-_Chest_Version": {"name": "Chest Dips", "primary": ["chest"], "secondary": ["triceps", "front-delts"]},
    "Dips_-_Triceps_Version": {"name": "Triceps Dips", "primary": ["triceps"], "secondary": ["chest", "front-delts"]},
    "Bench_Dips": {"primary": ["triceps"], "secondary": ["chest", "front-delts"]},
    "Dip_Machine": {"name": "Machine Dip", "primary": ["triceps"], "secondary": ["chest", "front-delts"]},
    "Push-Ups_-_Close_Triceps_Position": {"name": "Close-Grip Push-Up", "primary": ["triceps"], "secondary": ["chest", "front-delts"]},
    "Tate_Press": {"primary": ["triceps"], "secondary": ["chest"]},
    # reverse curls are brachioradialis/forearm work first
    "Reverse_Barbell_Curl": {"primary": ["forearms"], "secondary": ["biceps"]},
    "Reverse_Cable_Curl": {"primary": ["forearms"], "secondary": ["biceps"]},
    "Standing_Dumbbell_Reverse_Curl": {"primary": ["forearms"], "secondary": ["biceps"]},
    "Zottman_Curl": {"primary": ["biceps"], "secondary": ["forearms"]},
    "Hammer_Curls": {"name": "Hammer Curl", "primary": ["biceps"], "secondary": ["forearms"]},
    "Cross_Body_Hammer_Curl": {"primary": ["biceps"], "secondary": ["forearms"]},
    "Cable_Hammer_Curls_-_Rope_Attachment": {"name": "Cable Rope Hammer Curl", "primary": ["biceps"], "secondary": ["forearms"]},
    "Drag_Curl": {"primary": ["biceps"], "secondary": ["forearms", "front-delts"], "type": "isolation"},
    "High_Cable_Curls": {"name": "High Cable Curl", "type": "isolation"},
    "Preacher_Curl": {"name": "EZ-Bar Preacher Curl", "equipment": "ez-bar"},
    # back
    "Leverage_Iso_Row": {"name": "Plate-Loaded Iso Row", "primary": ["mid-back"], "secondary": ["lats", "biceps", "rear-delts"]},
    "Kneeling_High_Pulley_Row": {"primary": ["lats"], "secondary": ["mid-back", "biceps"]},
    "Incline_Bench_Pull": {"name": "Chest-Supported Barbell Row", "type": "compound"},
    "Straight-Arm_Pulldown": {"name": "Straight-Arm Pulldown", "primary": ["lats"], "secondary": ["triceps", "rear-delts"]},
    "Chin-Up": {"name": "Chin-Up", "primary": ["lats"], "secondary": ["biceps", "mid-back", "forearms"]},
    "Pullups": {"name": "Pull-Up", "primary": ["lats"], "secondary": ["biceps", "mid-back", "rear-delts"]},
    "Weighted_Pull_Ups": {"name": "Weighted Pull-Up", "primary": ["lats"], "secondary": ["biceps", "mid-back", "rear-delts"], "type": "compound"},
    "Band_Assisted_Pull-Up": {"name": "Band-Assisted Pull-Up", "primary": ["lats"], "secondary": ["biceps", "mid-back"], "type": "compound"},
    "Scapular_Pull-Up": {"name": "Scapular Pull-Up", "primary": ["traps"], "secondary": ["lats", "mid-back"], "type": "isolation"},
    "Inverted_Row": {"name": "Inverted Row", "primary": ["mid-back"], "secondary": ["lats", "biceps", "rear-delts"], "type": "compound"},
    "Hyperextensions_Back_Extensions": {"name": "Back Extension", "primary": ["lower-back"], "secondary": ["glutes", "hamstrings"]},
    "Hyperextensions_With_No_Hyperextension_Bench": {"name": "Floor Back Extension (Superman)", "primary": ["lower-back"], "secondary": ["glutes", "hamstrings"], "equipment": "bodyweight"},
    "Reverse_Hyperextension": {"primary": ["lower-back", "glutes"], "secondary": ["hamstrings"]},
    "Good_Morning": {"name": "Barbell Good Morning", "primary": ["lower-back", "hamstrings"], "secondary": ["glutes"]},
    "Seated_Good_Mornings": {"name": "Seated Barbell Good Morning", "primary": ["lower-back"], "secondary": ["glutes"]},
    "Barbell_Deadlift": {"name": "Conventional Deadlift", "primary": ["lower-back", "hamstrings"], "secondary": ["glutes", "traps", "forearms", "quads"]},
    "Rack_Pulls": {"name": "Rack Pull", "primary": ["lower-back", "traps"], "secondary": ["glutes", "hamstrings", "forearms"]},
    "Deficit_Deadlift": {"primary": ["lower-back", "hamstrings"], "secondary": ["glutes", "quads", "traps", "forearms"]},
    "Trap_Bar_Deadlift": {"primary": ["quads", "glutes"], "secondary": ["hamstrings", "lower-back", "traps"], "type": "compound"},
    # legs
    "Sumo_Deadlift": {"primary": ["hamstrings", "glutes"], "secondary": ["adductors", "quads", "lower-back", "forearms"]},
    "Stiff-Legged_Barbell_Deadlift": {"name": "Stiff-Leg Barbell Deadlift", "primary": ["hamstrings"], "secondary": ["glutes", "lower-back"]},
    "Stiff-Legged_Dumbbell_Deadlift": {"name": "Dumbbell Romanian Deadlift", "primary": ["hamstrings"], "secondary": ["glutes", "lower-back"]},
    "Smith_Machine_Stiff-Legged_Deadlift": {"name": "Smith Machine Stiff-Leg Deadlift", "primary": ["hamstrings"], "secondary": ["glutes", "lower-back"]},
    "Romanian_Deadlift": {"name": "Romanian Deadlift", "primary": ["hamstrings"], "secondary": ["glutes", "lower-back"]},
    "Glute_Ham_Raise": {"primary": ["hamstrings"], "secondary": ["glutes", "calves"]},
    "Natural_Glute_Ham_Raise": {"primary": ["hamstrings"], "secondary": ["glutes", "calves"]},
    "Lying_Leg_Curls": {"name": "Lying Leg Curl"},
    "Cable_Hip_Adduction": {"name": "Cable Hip Adduction", "primary": ["adductors"], "secondary": [], "type": "isolation"},
    "Thigh_Adductor": {"name": "Adductor Machine", "primary": ["adductors"], "secondary": [], "type": "isolation"},
    "Thigh_Abductor": {"name": "Abductor Machine", "primary": ["abductors"], "secondary": ["glutes"], "type": "isolation"},
    "Monster_Walk": {"name": "Banded Monster Walk", "primary": ["abductors"], "secondary": ["glutes"], "type": "isolation", "prescription": "3 sets × 12–20 steps each way"},
    "Band_Hip_Adductions": {"name": "Band Standing Hip Abduction", "primary": ["abductors"], "secondary": ["glutes"], "type": "isolation"},
    "Plie_Dumbbell_Squat": {"name": "Dumbbell Plié Squat", "primary": ["adductors", "quads"], "secondary": ["glutes", "hamstrings"]},
    "Barbell_Side_Split_Squat": {"name": "Barbell Lateral Squat", "primary": ["quads"], "secondary": ["adductors", "glutes", "hamstrings"]},
    "Wide_Stance_Barbell_Squat": {"primary": ["quads", "glutes"], "secondary": ["adductors", "hamstrings", "lower-back"]},
    "Box_Squat": {"primary": ["quads", "glutes"], "secondary": ["adductors", "hamstrings", "lower-back"]},
    "Barbell_Squat": {"name": "Barbell Back Squat", "primary": ["quads"], "secondary": ["glutes", "hamstrings", "lower-back"]},
    "Front_Barbell_Squat": {"name": "Barbell Front Squat", "primary": ["quads"], "secondary": ["glutes", "abs", "lower-back"]},
    "Goblet_Squat": {"equipment": "kettlebell", "primary": ["quads"], "secondary": ["glutes", "adductors", "abs"]},
    "Hack_Squat": {"name": "Machine Hack Squat", "primary": ["quads"], "secondary": ["glutes", "hamstrings"]},
    "Leg_Press": {"primary": ["quads"], "secondary": ["glutes", "hamstrings"]},
    "Narrow_Stance_Leg_Press": {"name": "Narrow-Stance Leg Press", "primary": ["quads"], "secondary": ["glutes"]},
    "Split_Squat_with_Dumbbells": {"name": "Rear-Foot-Elevated Split Squat (Dumbbell)", "primary": ["quads", "glutes"], "secondary": ["hamstrings", "abductors"]},
    "Smith_Single-Leg_Split_Squat": {"name": "Smith Machine Split Squat", "primary": ["quads", "glutes"], "secondary": ["hamstrings"]},
    "Dumbbell_Lunges": {"name": "Dumbbell Lunge", "primary": ["quads", "glutes"], "secondary": ["hamstrings", "calves"]},
    "Dumbbell_Rear_Lunge": {"name": "Dumbbell Reverse Lunge", "primary": ["quads", "glutes"], "secondary": ["hamstrings", "calves"]},
    "Barbell_Lunge": {"primary": ["quads", "glutes"], "secondary": ["hamstrings", "calves"]},
    "Barbell_Walking_Lunge": {"primary": ["quads", "glutes"], "secondary": ["hamstrings", "adductors", "calves"]},
    "Bodyweight_Walking_Lunge": {"primary": ["quads", "glutes"], "secondary": ["hamstrings", "calves"]},
    "Dumbbell_Step_Ups": {"name": "Dumbbell Step-Up", "primary": ["quads", "glutes"], "secondary": ["hamstrings", "calves", "abductors"]},
    "Dumbbell_Squat": {"name": "Dumbbell Squat", "primary": ["quads"], "secondary": ["glutes", "hamstrings"]},
    "Smith_Machine_Squat": {"primary": ["quads"], "secondary": ["glutes", "hamstrings"]},
    "Bodyweight_Squat": {"primary": ["quads"], "secondary": ["glutes", "hamstrings"]},
    "Single_Leg_Glute_Bridge": {"primary": ["glutes"], "secondary": ["hamstrings", "abductors"]},
    "Step-up_with_Knee_Raise": {"name": "Step-Up with Knee Raise", "primary": ["glutes"], "secondary": ["quads", "hamstrings", "abductors"]},
    "One-Legged_Cable_Kickback": {"name": "Cable Glute Kickback", "primary": ["glutes"], "secondary": ["hamstrings"]},
    "Glute_Kickback": {"name": "Quadruped Glute Kickback", "primary": ["glutes"], "secondary": ["hamstrings"]},
    "Leg_Lift": {"name": "Standing Leg Kickback", "primary": ["glutes"], "secondary": ["hamstrings"], "type": "isolation"},
    "Hip_Extension_with_Bands": {"name": "Band Hip Extension", "primary": ["glutes"], "secondary": ["hamstrings"], "type": "isolation"},
    "Pull_Through": {"name": "Cable Pull-Through", "primary": ["glutes"], "secondary": ["hamstrings", "lower-back"]},
    "Butt_Lift_Bridge": {"name": "Glute Bridge", "primary": ["glutes"], "secondary": ["hamstrings"]},
    "Barbell_Glute_Bridge": {"primary": ["glutes"], "secondary": ["hamstrings"]},
    "Barbell_Hip_Thrust": {"primary": ["glutes"], "secondary": ["hamstrings", "quads"]},
    "Calf_Press": {"name": "Seated Calf Press Machine"},
    "Barbell_Shrug": {"primary": ["traps"], "secondary": ["forearms", "neck"]},
    "Dumbbell_Shrug": {"primary": ["traps"], "secondary": ["forearms", "neck"]},
    "Leverage_Shrug": {"name": "Machine Shrug", "primary": ["traps"], "secondary": ["forearms", "neck"]},
    "Cable_Shrugs": {"name": "Cable Shrug", "primary": ["traps"], "secondary": ["forearms"]},
    "Calf-Machine_Shoulder_Shrug": {"name": "Calf-Machine Shrug", "primary": ["traps"], "secondary": ["forearms"]},
    "Barbell_Shrug_Behind_The_Back": {"primary": ["traps"], "secondary": ["forearms", "mid-back"]},
    "Smith_Machine_Behind_the_Back_Shrug": {"primary": ["traps"], "secondary": ["forearms"]},
    # core
    "Plank": {"type": "isolation", "prescription": "3 sets × 30–60 sec", "primary": ["abs"], "secondary": ["obliques", "front-delts", "glutes"]},
    "Side_Bridge": {"name": "Side Plank", "steps": ["Lie on your side with your forearm on the floor, elbow directly under your shoulder, and legs stacked.", "Brace your abs and lift your hips so your body forms a straight line from head to feet.", "Hold without letting the hips sag, then lower with control and switch sides."], "primary": ["obliques"], "secondary": ["abs", "glutes", "abductors"], "type": "isolation", "prescription": "3 sets × 20–45 sec each side"},
    "Standing_Cable_Wood_Chop": {"name": "Cable Wood Chop", "primary": ["obliques"], "secondary": ["abs", "front-delts"]},
    "Standing_Cable_Lift": {"name": "Cable Lift (Low-to-High Chop)", "primary": ["obliques"], "secondary": ["abs", "front-delts"]},
    "Pallof_Press": {"primary": ["obliques"], "secondary": ["abs", "front-delts"], "prescription": "3 sets × 10–12 reps each side"},
    "Pallof_Press_With_Rotation": {"primary": ["obliques"], "secondary": ["abs", "front-delts"], "prescription": "3 sets × 10–12 reps each side"},
    "Russian_Twist": {"primary": ["obliques"], "secondary": ["abs", "lower-back"], "type": "isolation"},
    "Cable_Russian_Twists": {"name": "Cable Russian Twist", "primary": ["obliques"], "secondary": ["abs"], "type": "isolation"},
    "Seated_Barbell_Twist": {"primary": ["obliques"], "secondary": ["abs"], "type": "isolation"},
    "Dumbbell_Side_Bend": {"primary": ["obliques"], "secondary": ["lower-back"], "type": "isolation"},
    "Barbell_Side_Bend": {"primary": ["obliques"], "secondary": ["lower-back"], "type": "isolation"},
    "One-Arm_High-Pulley_Cable_Side_Bends": {"name": "Cable Side Bend", "primary": ["obliques"], "secondary": ["lower-back"], "type": "isolation"},
    "Decline_Oblique_Crunch": {"primary": ["obliques"], "secondary": ["abs"], "type": "isolation"},
    "Oblique_Crunches": {"primary": ["obliques"], "secondary": ["abs"], "type": "isolation"},
    "Landmine_180s": {"name": "Landmine 180", "primary": ["obliques"], "secondary": ["abs", "front-delts", "glutes"], "type": "isolation"},
    "Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists": {"name": "Kneeling Cable Crunch with Oblique Twist", "primary": ["abs"], "secondary": ["obliques"], "type": "isolation"},
    "Ab_Roller": {"name": "Ab Wheel Rollout", "primary": ["abs"], "secondary": ["lower-back", "lats", "front-delts"], "type": "compound"},
    "Barbell_Ab_Rollout_-_On_Knees": {"name": "Barbell Rollout (Knees)", "primary": ["abs"], "secondary": ["lower-back", "lats", "front-delts"]},
    "Hanging_Leg_Raise": {"primary": ["abs"], "secondary": ["obliques", "forearms"], "type": "isolation"},
    "Knee_Hip_Raise_On_Parallel_Bars": {"name": "Captain's Chair Knee Raise", "primary": ["abs"], "secondary": ["obliques"], "type": "isolation"},
    "Flat_Bench_Lying_Leg_Raise": {"name": "Lying Leg Raise", "primary": ["abs"], "secondary": ["obliques"], "type": "isolation"},
    # forearms / neck
    "Plate_Pinch": {"name": "Plate Pinch Hold", "type": "isolation", "prescription": "3 sets × 20–40 sec"},
    "Wrist_Roller": {"primary": ["forearms"], "secondary": ["front-delts"], "type": "isolation", "prescription": "2–3 rounds up and down"},
    "Isometric_Neck_Exercise_-_Front_And_Back": {"name": "Isometric Neck Hold (Front and Back)", "prescription": "2–3 sets × 10–20 sec each direction"},
    "Isometric_Neck_Exercise_-_Sides": {"name": "Isometric Neck Hold (Sides)", "prescription": "2–3 sets × 10–20 sec each side"},
}

# ---------------------------------------------------------------- staples
# muscle -> ordered list of ids (order = rank among staples)
STAPLES = {
    "chest": ["Barbell_Bench_Press_-_Medium_Grip", "Barbell_Incline_Bench_Press_-_Medium_Grip", "Dumbbell_Bench_Press",
              "Incline_Dumbbell_Press", "Cable_Crossover", "Butterfly", "Dips_-_Chest_Version", "Pushups"],
    "front-delts": ["Standing_Military_Press", "Seated_Dumbbell_Press", "Machine_Shoulder_Military_Press",
                    "Arnold_Dumbbell_Press", "Front_Dumbbell_Raise", "Dumbbell_One-Arm_Shoulder_Press"],
    "side-delts": ["Side_Lateral_Raise", "Cable_Seated_Lateral_Raise", "Seated_Side_Lateral_Raise",
                   "One-Arm_Incline_Lateral_Raise", "Upright_Barbell_Row", "One-Arm_Side_Laterals"],
    "rear-delts": ["Reverse_Machine_Flyes", "Face_Pull", "Reverse_Flyes", "Cable_Rear_Delt_Fly",
                   "Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench", "Band_Pull_Apart"],
    "traps": ["Barbell_Shrug", "Dumbbell_Shrug", "Leverage_Shrug", "Cable_Shrugs", "Upright_Cable_Row"],
    "lats": ["Pullups", "Chin-Up", "Wide-Grip_Lat_Pulldown", "Close-Grip_Front_Lat_Pulldown",
             "Underhand_Cable_Pulldowns", "Straight-Arm_Pulldown", "One_Arm_Lat_Pulldown"],
    "mid-back": ["Bent_Over_Barbell_Row", "Seated_Cable_Rows", "One-Arm_Dumbbell_Row", "T-Bar_Row_with_Handle",
                 "Leverage_Iso_Row", "Dumbbell_Incline_Row", "Bent_Over_Two-Dumbbell_Row"],
    "lower-back": ["Barbell_Deadlift", "Hyperextensions_Back_Extensions", "Rack_Pulls", "Good_Morning",
                   "Reverse_Hyperextension"],
    "biceps": ["Barbell_Curl", "EZ-Bar_Curl", "Dumbbell_Alternate_Bicep_Curl", "Hammer_Curls", "Incline_Dumbbell_Curl",
               "Preacher_Curl", "Standing_Biceps_Cable_Curl"],
    "triceps": ["Triceps_Pushdown_-_Rope_Attachment", "Triceps_Pushdown", "Close-Grip_Barbell_Bench_Press",
                "Dips_-_Triceps_Version", "EZ-Bar_Skullcrusher", "Triceps_Overhead_Extension_with_Rope",
                "Standing_Dumbbell_Triceps_Extension"],
    "forearms": ["Palms-Up_Barbell_Wrist_Curl_Over_A_Bench", "Palms-Down_Wrist_Curl_Over_A_Bench", "Reverse_Barbell_Curl",
                 "Seated_Dumbbell_Palms-Up_Wrist_Curl", "Finger_Curls"],
    "abs": ["Cable_Crunch", "Hanging_Leg_Raise", "Knee_Hip_Raise_On_Parallel_Bars", "Ab_Roller", "Plank",
            "Ab_Crunch_Machine", "Decline_Crunch"],
    "obliques": ["Standing_Cable_Wood_Chop", "Pallof_Press", "Russian_Twist", "One-Arm_High-Pulley_Cable_Side_Bends",
                 "Dumbbell_Side_Bend", "Side_Bridge", "Decline_Oblique_Crunch"],
    "glutes": ["Barbell_Hip_Thrust", "Barbell_Glute_Bridge", "Pull_Through", "One-Legged_Cable_Kickback",
               "Single_Leg_Glute_Bridge", "Glute_Kickback"],
    "quads": ["Barbell_Squat", "Front_Barbell_Squat", "Leg_Press", "Hack_Squat", "Leg_Extensions", "Goblet_Squat",
              "Split_Squat_with_Dumbbells", "Barbell_Walking_Lunge"],
    "hamstrings": ["Romanian_Deadlift", "Lying_Leg_Curls", "Seated_Leg_Curl", "Stiff-Legged_Dumbbell_Deadlift",
                   "Glute_Ham_Raise", "Standing_Leg_Curl"],
    "adductors": ["Thigh_Adductor", "Cable_Hip_Adduction", "Plie_Dumbbell_Squat"],
    "abductors": ["Thigh_Abductor", "Monster_Walk", "Band_Hip_Adductions"],
    "calves": ["Standing_Calf_Raises", "Seated_Calf_Raise", "Calf_Press_On_The_Leg_Press_Machine",
               "Standing_Dumbbell_Calf_Raise", "Standing_Barbell_Calf_Raise", "Dumbbell_Seated_One-Leg_Calf_Raise"],
    "neck": ["Lying_Face_Down_Plate_Neck_Resistance", "Lying_Face_Up_Plate_Neck_Resistance",
             "Seated_Head_Harness_Neck_Resistance", "Isometric_Neck_Exercise_-_Front_And_Back",
             "Isometric_Neck_Exercise_-_Sides"],
}

# Hand-written cues for every staple (what a coach says mid-set).
CUES = {
    # chest
    "Barbell_Bench_Press_-_Medium_Grip": ["Shoulder blades pinched and down", "Feet planted, chest up", "Bar to lower chest, elbows ~45°", "Drive the bar up and slightly back"],
    "Barbell_Incline_Bench_Press_-_Medium_Grip": ["Bench at 30°, blades pinched", "Bar to upper chest", "Elbows tucked ~45°, not flared", "Press up and slightly back"],
    "Dumbbell_Bench_Press": ["Blades pinched, chest proud", "Lower to a deep chest stretch", "Wrists stacked over elbows", "Press up and slightly in"],
    "Incline_Dumbbell_Press": ["Bench 30–45°, blades pinched", "Stretch at the bottom, elbows ~45°", "Press up, bring bells close at top", "Don't bounce off the chest"],
    "Cable_Crossover": ["Slight bend in elbows, locked", "Hug a big tree, hands to midline", "Squeeze pecs for a beat", "Control the stretch back"],
    "Butterfly": ["Chest up, shoulders back and down", "Lead with elbows, not hands", "Squeeze hard at the front", "Slow return, stop at a stretch"],
    "Dips_-_Chest_Version": ["Lean forward, chest over hands", "Elbows flared slightly", "Lower to a deep chest stretch", "Don't lock out hard at the top"],
    "Pushups": ["Body one straight line", "Hands under shoulders, elbows ~45°", "Chest to the floor", "Push the floor away"],
    "Leverage_Incline_Chest_Press": ["Bench set to ~30–45°", "Handles at upper-chest height", "Press up and slightly in", "Shoulders down, no shrugging"],
    "Incline_Dumbbell_Flyes": ["Bench 30°, blades pinched", "Slight elbow bend, locked in", "Arc up toward your upper chest", "Stop at a deep chest stretch"],
    "Low_Cable_Crossover": ["Pulleys low, step forward", "Sweep hands up to chin height", "Squeeze the upper chest", "Slow lowering, keep elbows soft"],
    "Leverage_Chest_Press": ["Handles at mid-chest height", "Back flat, shoulders down", "Press without locking out hard", "Slow return to a stretch"],
    "Dumbbell_Flyes": ["Blades pinched, slight elbow bend", "Open wide to a chest stretch", "Hug the arc back together", "Don't go lower than shoulder level"],
    "Decline_Barbell_Bench_Press": ["Secure feet, blades pinched", "Bar to the lower chest", "Elbows ~45°, not flared", "Press up and slightly back"],
    "Decline_Dumbbell_Bench_Press": ["Secure feet, blades pinched", "Bells to the lower chest", "Wrists stacked over elbows", "Press up and slightly in"],
    "Decline_Dumbbell_Flyes": ["Secure feet, slight elbow bend", "Open wide to a chest stretch", "Arc down toward the lower chest", "Slow, controlled return"],
    # front delts
    "Standing_Military_Press": ["Squeeze glutes, ribs down", "Bar over mid-foot at lockout", "Head through at the top", "Forearms vertical"],
    "Seated_Dumbbell_Press": ["Back against the pad, ribs down", "Forearms vertical, bells over elbows", "Press up and slightly in", "Lower to ear level"],
    "Machine_Shoulder_Military_Press": ["Seat so handles start at shoulder height", "Back flat on the pad", "Press without shrugging", "Slow 2-second lower"],
    "Arnold_Dumbbell_Press": ["Start palms facing you", "Rotate as you press up", "Smooth, no momentum", "Reverse the twist on the way down"],
    "Front_Dumbbell_Raise": ["Slight bend in elbows", "Raise to eye level only", "No swinging from the hips", "Lower slower than you lift"],
    "Dumbbell_One-Arm_Shoulder_Press": ["Brace your abs, don't lean", "Press straight overhead", "Bell finishes over your ear", "Control the way down"],
    # side delts
    "Side_Lateral_Raise": ["Lead with the elbows, not the hands", "Slight forward lean, pinky up a touch", "Stop at shoulder height", "Slow lower, no swinging"],
    "Cable_Seated_Lateral_Raise": ["Constant tension from the cable", "Lead with the elbow", "Raise to shoulder height", "Don't shrug"],
    "Seated_Side_Lateral_Raise": ["Sit tall, no body English", "Elbows slightly bent", "Raise to shoulder height", "Pause, then lower slow"],
    "One-Arm_Incline_Lateral_Raise": ["Lie on your side on an incline bench", "Lift the elbow, not the wrist", "Stop at shoulder height", "Slow negative"],
    "Upright_Barbell_Row": ["Grip about shoulder width", "Elbows lead, higher than the hands", "Pull to lower chest", "Stop if shoulders pinch"],
    "One-Arm_Side_Laterals": ["Brace on a support, stay square", "Lead with the elbow", "Raise to shoulder height", "Slow lower"],
    # rear delts
    "Reverse_Machine_Flyes": ["Chest tight on the pad", "Lead with elbows, arms wide", "Squeeze the back of the shoulders", "Don't shrug"],
    "Face_Pull": ["Rope to forehead, hands split wide", "Elbows high, pull apart", "Squeeze the rear delts", "Light weight, strict form"],
    "Reverse_Flyes": ["Hinge until torso is near parallel", "Slight bend in elbows", "Raise arms out wide", "Squeeze, don't swing"],
    "Cable_Rear_Delt_Fly": ["Arms cross, grab opposite handles", "Pull wide, elbows slightly bent", "Squeeze rear delts", "Slow return"],
    "Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench": ["Chest on the bench, neck neutral", "Raise out to the sides", "Squeeze the back of the shoulders", "Light bells, slow reps"],
    "Band_Pull_Apart": ["Arms straight in front", "Pull the band to your chest", "Squeeze shoulder blades", "Slow return"],
    # traps
    "Barbell_Shrug": ["Straight up and down, no rolling", "Shrug ears to shoulders", "Pause at the top", "Arms stay straight"],
    "Dumbbell_Shrug": ["Bells at your sides, chest up", "Shrug straight up", "Hold the top for a beat", "Full stretch at the bottom"],
    "Leverage_Shrug": ["Stand tall, chest up", "Shrug straight up, no rolling", "Pause at the top", "Lower with control"],
    "Cable_Shrugs": ["Stand tall, arms straight", "Shrug straight up", "Squeeze at the top", "Lower with control"],
    "Upright_Cable_Row": ["Elbows lead, higher than the hands", "Pull to lower chest", "Keep the cable close to the body", "Stop if shoulders pinch"],
    # lats
    "Pullups": ["Start from a dead hang, shoulders down", "Think elbows to your hips", "Chest to the bar", "Lower fully under control"],
    "Chin-Up": ["Palms facing you, shoulder width", "Chest up toward the bar", "Squeeze the lats, not just arms", "Full hang each rep"],
    "Wide-Grip_Lat_Pulldown": ["Chest up, slight lean back", "Drive elbows down to your sides", "Bar to upper chest", "Don't swing; control the return"],
    "Close-Grip_Front_Lat_Pulldown": ["Chest up, slight lean back", "Pull elbows down and back", "Bar to upper chest", "Stretch the lats at the top"],
    "Underhand_Cable_Pulldowns": ["Palms toward you, shoulder width", "Elbows to your ribs", "Chest up to meet the bar", "Full stretch at the top"],
    "Straight-Arm_Pulldown": ["Arms nearly straight, slight bend", "Sweep the bar to your thighs", "Squeeze the lats", "Hips hinged, back flat"],
    "One_Arm_Lat_Pulldown": ["Lean slightly away, chest open", "Pull elbow to your hip", "Full stretch at the top", "Don't twist the torso"],
    # mid-back
    "Bent_Over_Barbell_Row": ["Hinge to ~45°, flat back", "Pull to your lower ribs", "Squeeze shoulder blades together", "Don't heave with the hips"],
    "Seated_Cable_Rows": ["Sit tall, chest up", "Pull handle to your belly", "Squeeze blades at the end", "Stretch forward without rounding"],
    "One-Arm_Dumbbell_Row": ["Flat back, braced on the bench", "Pull elbow toward your hip", "Don't rotate the torso", "Full stretch at the bottom"],
    "T-Bar_Row_with_Handle": ["Flat back, chest up", "Pull the handle to your chest", "Squeeze shoulder blades", "No jerking; control the weight"],
    "Leverage_Iso_Row": ["Chest pinned to the pad", "Pull elbows back past your torso", "Squeeze blades together", "Slow return, full stretch"],
    "Dumbbell_Incline_Row": ["Chest on an incline bench", "Pull elbows toward your hips", "Squeeze blades at the top", "No shrugging"],
    "Bent_Over_Two-Dumbbell_Row": ["Hinge ~45°, flat back", "Pull bells to your lower ribs", "Elbows close to the body", "Full stretch at the bottom"],
    # lower back
    "Barbell_Deadlift": ["Bar over mid-foot, shins to the bar", "Lats tight, chest up", "Push the floor away", "Hips and shoulders rise together"],
    "Hyperextensions_Back_Extensions": ["Hips on the pad, back neutral", "Hinge from the hips", "Stop at a straight line, no arching", "Squeeze glutes at the top"],
    "Rack_Pulls": ["Bar at knee height, lats tight", "Drive hips forward", "Squeeze glutes at lockout", "Don't lean back at the top"],
    "Good_Morning": ["Bar low on your traps, chest up", "Push hips straight back", "Soft knees, flat back", "Stop at hamstring stretch"],
    "Reverse_Hyperextension": ["Hold the handles, don't swing", "Lift legs to body line", "Squeeze glutes at the top", "Slow, controlled lower"],
    # biceps
    "Barbell_Curl": ["Elbows pinned at your sides", "Squeeze at the top", "Slow lower, no swinging", "Wrists neutral"],
    "EZ-Bar_Curl": ["Elbows pinned at your sides", "Curl up, squeeze hard", "Lower for a full second", "Don't lean back"],
    "Dumbbell_Alternate_Bicep_Curl": ["Elbows stay at your sides", "Supinate as you curl", "Squeeze at the top", "Control the lowering"],
    "Hammer_Curls": ["Palms face each other", "Elbows stay pinned", "No swinging", "Slow lowering"],
    "Incline_Dumbbell_Curl": ["Back against the bench", "Let arms hang behind the torso", "Curl without moving the elbow", "Full stretch at the bottom"],
    "Preacher_Curl": ["Armpits snug on the pad", "Lower to a full stretch", "Don't swing at the bottom", "Squeeze the top"],
    "Standing_Biceps_Cable_Curl": ["Elbows pinned, tension throughout", "Squeeze at the top", "Slow lower", "Stand tall"],
    # triceps
    "Triceps_Pushdown_-_Rope_Attachment": ["Elbows pinned to your sides", "Split the rope at the bottom", "Squeeze triceps fully", "Slow return to 90°"],
    "Triceps_Pushdown": ["Elbows pinned, upper arms still", "Push to full extension", "Squeeze at the bottom", "Return to 90° only"],
    "Close-Grip_Barbell_Bench_Press": ["Hands just inside shoulder width", "Elbows tucked close", "Bar to lower chest", "Press with the triceps"],
    "Dips_-_Triceps_Version": ["Stay upright, elbows tucked", "Lower to about 90°", "Press to near lockout", "Body vertical, don't flare"],
    "EZ-Bar_Skullcrusher": ["Upper arms vertical, still", "Lower the bar to your forehead", "Elbows in, don't flare", "Extend fully, squeeze"],
    "Triceps_Overhead_Extension_with_Rope": ["Elbows point forward, close", "Full stretch behind the head", "Extend completely", "Ribs down, no arching"],
    "Standing_Dumbbell_Triceps_Extension": ["Elbows close to your ears", "Lower for a deep stretch", "Extend fully", "Upper arms stay still"],
    # forearms
    "Palms-Up_Barbell_Wrist_Curl_Over_A_Bench": ["Forearms flat on the bench", "Let the bar roll to your fingertips", "Curl up through the wrist", "Slow, full range"],
    "Palms-Down_Wrist_Curl_Over_A_Bench": ["Forearms flat on the bench", "Lighter than palms-up", "Extend the wrist up", "Slow lower"],
    "Reverse_Barbell_Curl": ["Overhand grip, elbows pinned", "Wrists locked straight", "Squeeze the top forearm", "Lower slowly"],
    "Seated_Dumbbell_Palms-Up_Wrist_Curl": ["Forearms rest on your thighs", "Roll bell to fingertips", "Curl up as high as possible", "Slow lower"],
    "Finger_Curls": ["Let the bar roll to your fingertips", "Curl fingers closed, then wrist", "Slow and full range", "Forearms stay still"],
    # abs
    "Cable_Crunch": ["Kneel, hips fixed", "Curl ribs toward your pelvis", "Round the spine, don't hinge", "Exhale hard at the bottom"],
    "Hanging_Leg_Raise": ["Dead hang, don't swing", "Tilt the pelvis up first", "Raise legs without momentum", "Lower slowly"],
    "Knee_Hip_Raise_On_Parallel_Bars": ["Back flat on the pad", "Curl pelvis up at the top", "Knees to chest, no swing", "Slow lowering"],
    "Ab_Roller": ["Tuck the pelvis, ribs down", "Roll out only as far as you can brace", "Squeeze abs to pull back", "Don't sag the low back"],
    "Plank": ["Body in one line", "Squeeze glutes and quads", "Ribs down, don't sag", "Breathe steadily"],
    "Ab_Crunch_Machine": ["Curl ribs toward hips", "Don't pull with your arms", "Exhale at the bottom", "Control the return"],
    "Decline_Crunch": ["Curl up, lower back stays still", "Hands light, not behind head", "Exhale as you crunch", "Slow lower"],
    # obliques
    "Standing_Cable_Wood_Chop": ["Rotate through your torso", "Arms stay long", "Pivot the back foot", "Control the return"],
    "Pallof_Press": ["Stand square, resist the twist", "Press straight out, hold 2 sec", "Ribs down, glutes tight", "Don't let the cable pull you"],
    "Russian_Twist": ["Lean back, chest up", "Rotate ribs, not just arms", "Feet up or anchored", "Slow, controlled twists"],
    "One-Arm_High-Pulley_Cable_Side_Bends": ["Stand tall, bend sideways", "Crunch the side toward the hip", "Don't lean forward", "Slow return"],
    "Dumbbell_Side_Bend": ["Bend straight to the side", "Don't twist or lean forward", "Squeeze the side up", "Moderate weight, high control"],
    "Side_Bridge": ["Elbow under shoulder", "Hips stacked, body in one line", "Squeeze the side up", "Don't let the hips drop"],
    "Decline_Oblique_Crunch": ["Rotate toward the opposite hip", "Lower back stays on the bench", "Exhale on the crunch", "Slow return"],
    # glutes
    "Barbell_Hip_Thrust": ["Shoulder blades on the bench", "Chin tucked, ribs down", "Drive through your heels", "Squeeze glutes at the top"],
    "Barbell_Glute_Bridge": ["Feet flat, knees ~90° at top", "Drive through your heels", "Squeeze glutes, don't arch", "Pause at the top"],
    "Pull_Through": ["Hinge back, soft knees", "Drive hips forward", "Squeeze glutes at the top", "Keep the back flat"],
    "One-Legged_Cable_Kickback": ["Hold the machine, brace your core", "Kick straight back, squeeze glute", "Don't arch the low back", "Slow return"],
    "Single_Leg_Glute_Bridge": ["Pelvis level, no hip drop", "Drive through the heel", "Squeeze glute at the top", "Controlled lower"],
    "Glute_Kickback": ["Brace your core, back flat", "Kick the heel to the ceiling", "Squeeze glute at the top", "Don't swing or arch"],
    # quads
    "Barbell_Squat": ["Brace your core before you descend", "Knees track over toes", "Hit full depth, chest up", "Drive through mid-foot"],
    "Front_Barbell_Squat": ["Elbows high, bar on the shoulders", "Stay upright", "Knees forward, deep squat", "Drive straight up"],
    "Leg_Press": ["Feet shoulder width, mid-platform", "Lower until knees near 90°", "Don't lock out hard", "Keep hips on the seat"],
    "Hack_Squat": ["Back flat against the pad", "Feet shoulder width, low-ish", "Knees track over toes", "Full depth, drive through mid-foot"],
    "Leg_Extensions": ["Adjust pad above your ankles", "Extend until legs are straight", "Squeeze quads at the top", "Slow lower"],
    "Goblet_Squat": ["Hold the bell at your chest", "Elbows inside your knees", "Sit between the legs, chest up", "Drive up through your heels"],
    "Split_Squat_with_Dumbbells": ["Rear foot on the bench", "Torso upright, front shin vertical", "Lower straight down", "Drive through the front heel"],
    "Barbell_Walking_Lunge": ["Long stride, torso upright", "Back knee toward the floor", "Front knee over the ankle", "Push off the front heel"],
    # hamstrings
    "Romanian_Deadlift": ["Hinge: push hips straight back", "Soft knees, bar close to the legs", "Feel the hamstrings stretch", "Stop when your back would round"],
    "Lying_Leg_Curls": ["Hips pressed to the pad", "Curl heels to your glutes", "Squeeze at the top", "Slow lower, full stretch"],
    "Seated_Leg_Curl": ["Pad on the back of the calves", "Curl all the way down", "Squeeze the hamstrings", "Slow return"],
    "Stiff-Legged_Dumbbell_Deadlift": ["Hinge from the hips", "Bells slide down the thighs", "Soft knees, flat back", "Squeeze glutes to stand"],
    "Glute_Ham_Raise": ["Lock the ankles, hips neutral", "Lower under control", "Curl up with your hamstrings", "Squeeze glutes at the top"],
    "Standing_Leg_Curl": ["Keep hips square", "Curl heel to your glute", "Squeeze at the top", "Slow lowering"],
    # adductors / abductors
    "Thigh_Adductor": ["Sit tall, back on the pad", "Squeeze knees together", "Pause at the close", "Return slowly, don't slam"],
    "Cable_Hip_Adduction": ["Stand tall, hold on for balance", "Sweep the leg across the body", "Squeeze the inner thigh", "Slow return"],
    "Plie_Dumbbell_Squat": ["Wide stance, toes turned out", "Knees track over the toes", "Chest up, sit between the legs", "Squeeze inner thighs to stand"],
    "Thigh_Abductor": ["Sit tall, back on the pad", "Push knees out wide", "Pause when fully open", "Slow return"],
    "Monster_Walk": ["Band above the knees, soft knees", "Small steps, stay in a half-squat", "Don't let knees cave in", "Keep your toes forward"],
    "Band_Hip_Adductions": ["Stand tall, hold on for balance", "Lift the leg straight out to the side", "Don't lean away from the leg", "Slow return"],
    # calves
    "Standing_Calf_Raises": ["Full stretch at the bottom", "Rise high onto the toes", "Pause 1 sec at the top", "Slow, no bouncing"],
    "Seated_Calf_Raise": ["Pad snug above the knees", "Full stretch at the bottom", "Rise high, pause at the top", "Slow, no bouncing"],
    "Calf_Press_On_The_Leg_Press_Machine": ["Balls of the feet on the platform", "Full stretch at the bottom", "Press as high as you can", "Don't bounce"],
    "Standing_Dumbbell_Calf_Raise": ["Stand on a step edge, hold a bell", "Full stretch at the bottom", "Rise onto the big toe", "Pause at the top"],
    "Standing_Barbell_Calf_Raise": ["Bar on your traps, step edge", "Full stretch at the bottom", "Rise high, pause at the top", "Slow, no bouncing"],
    "Dumbbell_Seated_One-Leg_Calf_Raise": ["Bell on the knee, ball of the foot", "Full stretch at the bottom", "Rise high, pause at the top", "Slow, one leg at a time"],
    # neck
    "Lying_Face_Down_Plate_Neck_Resistance": ["Light plate on the back of the head", "Slow, controlled nods", "Stop if you feel any pinch", "Don't jerk the plate"],
    "Lying_Face_Up_Plate_Neck_Resistance": ["Light plate on your forehead", "Chin tuck, slow lift", "Stop if you feel any pinch", "Don't jerk the plate"],
    "Seated_Head_Harness_Neck_Resistance": ["Light weight, harness snug", "Move through a small controlled range", "Keep the back straight", "Slow reps, stop at any pinch"],
    "Isometric_Neck_Exercise_-_Front_And_Back": ["Push into your hand, head stays still", "Build tension gradually", "Keep breathing", "Hold 10–20 sec"],
    "Isometric_Neck_Exercise_-_Sides": ["Push into your hand, head stays still", "Build tension gradually", "Keep breathing", "Hold 10–20 sec"],
}

# Movement-family cues for non-staples (only applied when the family is unambiguous).
# (regex on id, cues); first match wins.
FAMILY_CUE_RULES = [
    (r"Leg_Curl|Lying_Leg", ["Hips pressed down", "Curl through full range", "Slow lowering"]),
    (r"Wrist|Finger_Curl", ["Forearms rest on the bench or thighs", "Slow, full range", "Squeeze at the top"]),
    (r"Hammer.*Curl|Curl.*Hammer", ["Palms face each other", "Elbows stay pinned", "No swinging"]),
    (r"Reverse.*Curl", ["Overhand grip, elbows pinned", "Wrists locked straight", "Lower slowly"]),
    (r"Concentration", ["Elbow braced on your inner thigh", "Curl and squeeze hard", "Slow lowering"]),
    (r"Curl", ["Elbows stay at your sides", "Squeeze at the top", "Control the lowering"]),
    (r"Skull|Triceps_Ext|Tricep_Ext|Overhead.*Triceps|Triceps.*Extension", ["Upper arms stay still", "Extend fully, squeeze", "Slow, controlled lowering"]),
    (r"Pushdown", ["Elbows pinned to your sides", "Squeeze at full extension", "Slow return"]),
    (r"Tricep.*Kickback", ["Upper arm parallel to the floor", "Extend fully, squeeze", "Don't swing the weight"]),
    (r"Lateral_Raise|Side_Lateral|Laterals", ["Lead with the elbows", "Raise to shoulder height", "Slow lower, no swinging"]),
    (r"Shoulder_Press|Military_Press|Dumbbell_Press|Overhead.*Press", ["Brace your core, ribs down", "Press straight overhead", "Control the way down"]),
    (r"Rear_Delt|Rear-Delt|Reverse_Fl|Reverse_Machine|Rear_Lateral", ["Squeeze the back of the shoulders", "Lead with the elbows", "Don't shrug"]),
    (r"Upright", ["Elbows lead, higher than the hands", "Pull to lower chest", "Stop if shoulders pinch"]),
    (r"Bench_Press|Chest_Press|Incline_Press|Decline_Press|Smith_Machine_Incline", ["Shoulder blades pinched and down", "Control the lowering", "Press without bouncing"]),
    (r"Fl(y|ye|yes)\b|Crossover", ["Slight bend in elbows, locked", "Stretch, then squeeze the chest", "Slow, controlled return"]),
    (r"Push-?Up", ["Body one straight line", "Elbows about 45 degrees", "Chest to the floor"]),
    (r"Row", ["Flat back, chest up", "Pull elbows toward your hips", "Squeeze shoulder blades", "No jerking"]),
    (r"Pulldown|Pull-Up|Chin", ["Chest up, shoulders down", "Drive elbows to your sides", "Full stretch at the top"]),
    (r"Shrug", ["Shrug straight up, no rolling", "Pause at the top", "Lower with control"]),
    (r"Lunge|Split_Squat|Step", ["Torso upright", "Knee tracks over the ankle", "Push through the front heel"]),
    (r"Squat|Leg_Press", ["Brace your core", "Knees track over toes", "Drive through mid-foot"]),
    (r"Deadlift", ["Hinge at the hips", "Flat back, soft knees", "Squeeze glutes to stand"]),
    (r"Calf|Calves", ["Full stretch at the bottom", "Rise high, pause at the top", "Slow, no bouncing"]),
    (r"Crunch|Sit-Up|Leg_Raise", ["Exhale as you curl up", "Ribs toward pelvis", "Slow return, no yanking"]),
    (r"Twist|Side_Bend|Chop", ["Rotate through the torso", "Control both directions", "Keep the hips steady"]),
    (r"Hip_Thrust|Bridge", ["Drive through your heels", "Squeeze glutes at the top", "Don't arch the low back"]),
]

# Display-name cleanups (applied when OVR has no name)
NAMES = {
    "Machine_Shoulder_Military_Press": "Machine Shoulder Press",
    "Leverage_Shoulder_Press": "Plate-Loaded Shoulder Press",
    "Pushups": "Push-Up",
    "Dumbbell_Alternate_Bicep_Curl": "Alternating Dumbbell Curl",
    "Dumbbell_Bicep_Curl": "Dumbbell Curl",
    "Triceps_Pushdown_-_Rope_Attachment": "Triceps Rope Pushdown",
    "Triceps_Pushdown_-_V-Bar_Attachment": "Triceps V-Bar Pushdown",
    "Triceps_Pushdown": "Triceps Straight-Bar Pushdown",
    "Triceps_Overhead_Extension_with_Rope": "Cable Rope Overhead Triceps Extension",
    "Tricep_Dumbbell_Kickback": "Dumbbell Triceps Kickback",
    "Bent_Over_Barbell_Row": "Bent-Over Barbell Row",
    "Seated_Cable_Rows": "Seated Cable Row",
    "T-Bar_Row_with_Handle": "T-Bar Row",
    "Bent_Over_Two-Dumbbell_Row": "Bent-Over Two-Dumbbell Row",
    "Reverse_Grip_Bent-Over_Rows": "Reverse-Grip Bent-Over Row",
    "Smith_Machine_Bent_Over_Row": "Smith Machine Bent-Over Row",
    "Seated_One-arm_Cable_Pulley_Rows": "Seated One-Arm Cable Row",
    "Underhand_Cable_Pulldowns": "Underhand Lat Pulldown",
    "One_Arm_Lat_Pulldown": "One-Arm Lat Pulldown",
    "Close-Grip_Front_Lat_Pulldown": "Close-Grip Lat Pulldown",
    "V-Bar_Pulldown": "V-Bar Lat Pulldown",
    "Standing_Calf_Raises": "Standing Calf Raise (Machine)",
    "Calf_Press_On_The_Leg_Press_Machine": "Leg Press Calf Raise",
    "Dumbbell_Seated_One-Leg_Calf_Raise": "Seated One-Leg Dumbbell Calf Raise",
    "Leg_Extensions": "Leg Extension",
    "Single-Leg_Leg_Extension": "Single-Leg Leg Extension",
    "Lying_Face_Down_Plate_Neck_Resistance": "Prone Plate Neck Extension",
    "Lying_Face_Up_Plate_Neck_Resistance": "Supine Plate Neck Flexion",
    "Seated_Head_Harness_Neck_Resistance": "Neck Harness Resistance",
    "Crunches": "Crunch",
    "Concentration_Curls": "Concentration Curl",
    "Machine_Preacher_Curls": "Machine Preacher Curl",
    "Finger_Curls": "Finger Curl",
    "Palms-Up_Barbell_Wrist_Curl_Over_A_Bench": "Barbell Wrist Curl (Palms Up)",
    "Palms-Down_Wrist_Curl_Over_A_Bench": "Barbell Reverse Wrist Curl (Palms Down)",
    "Seated_Dumbbell_Palms-Up_Wrist_Curl": "Seated Dumbbell Wrist Curl",
    "Seated_Dumbbell_Palms-Down_Wrist_Curl": "Seated Dumbbell Reverse Wrist Curl",
    "Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench": "Chest-Supported Rear Delt Raise",
    "Reverse_Machine_Flyes": "Reverse Pec Deck (Rear Delt Machine)",
    "Reverse_Flyes": "Bent-Over Dumbbell Reverse Fly",
    "Standing_Biceps_Cable_Curl": "Standing Cable Curl",
    "Dumbbell_One-Arm_Shoulder_Press": "One-Arm Dumbbell Shoulder Press",
    "Incline_Dumbbell_Bench_With_Palms_Facing_In": "Incline Dumbbell Press (Neutral Grip)",
    "Single_Leg_Glute_Bridge": "Single-Leg Glute Bridge",
    "Cable_Preacher_Curl": "Cable Preacher Curl",
    "Close-Grip_EZ_Bar_Curl": "Close-Grip EZ-Bar Curl",
    "Wide-Grip_Standing_Barbell_Curl": "Wide-Grip Barbell Curl",
    "Bench_Dips": "Bench Dip",
    "Seated_Triceps_Press": "Seated Dumbbell Triceps Press",
    "Dumbbell_Lying_Pronation": "Dumbbell Lying Pronation",
    "Decline_Dumbbell_Flyes": "Decline Dumbbell Fly",
    "Dumbbell_Flyes": "Dumbbell Fly",
    "Incline_Dumbbell_Flyes": "Incline Dumbbell Fly",
    "Flat_Bench_Cable_Flyes": "Flat Bench Cable Fly",
    "Push-Ups_With_Feet_Elevated": "Feet-Elevated Push-Up",
    "Sit-Up": "Sit-Up",
    "Cable_Crossover": "Cable Crossover",
    "Standing_Cable_Chest_Press": "Standing Cable Chest Press",
    "One-Arm_Kettlebell_Row": "One-Arm Kettlebell Row",
    "Kettlebell_Seated_Press": "Seated Kettlebell Press",
    "Kettlebell_Overhead_Triceps_Extension": "Kettlebell Overhead Triceps Extension",
}

NAMES["Cable_Crossover"] = "Cable Crossover (High-to-Low)"
NAMES["Low_Cable_Crossover"] = "Low-to-High Cable Fly"
NAMES["Incline_Cable_Flye"] = "Incline Cable Fly"
NAMES["Push-Ups_With_Feet_Elevated"] = "Feet-Elevated Push-Up"

# ---------------------------------------------------------------- parts / emphasis (contract v2)
PARTS = {
    "chest": [
        ("upper-chest", "Upper chest", "Pectoralis major, clavicular head", ["front"],
         "Biased by pressing or flying on an incline (bench about 30–45°) and by sweeping the arms upward, as in low-to-high cable flyes. Feet-elevated push-ups shift load up too."),
        ("mid-chest", "Mid chest", "Pectoralis major, sternal head", ["front"],
         "The bulk of the pec, loaded by pressing and flying with the arms level with the torso: flat bench, flat flyes, pec deck and push-ups."),
        ("lower-chest", "Lower chest", "Pectoralis major, lower sternocostal and abdominal fibres", ["front"],
         "Biased by pressing downward and across: decline presses and flyes, chest-leaning dips and high-to-low cable crossovers."),
    ],
    "biceps": [
        ("biceps-long-head", "Biceps long head", "Biceps brachii, long head", ["front"],
         "The outer head; crosses the shoulder, so it works hardest with the upper arm behind the body, as in incline curls and drag curls."),
        ("biceps-short-head", "Biceps short head", "Biceps brachii, short head", ["front"],
         "The inner head; favoured when the upper arm is held in front of the body, as in preacher and spider curls, and with a wider grip."),
        ("brachialis", "Brachialis", "Brachialis", ["front"],
         "A deep elbow flexor under the biceps that works regardless of forearm rotation; neutral and overhand grips (hammer, reverse curls) lean on it most."),
    ],
    "triceps": [
        ("triceps-long-head", "Triceps long head", "Triceps brachii, long head", ["back"],
         "The only head crossing the shoulder; it's stretched and loaded most with the arm overhead or raised, as in overhead and lying extensions."),
        ("triceps-lateral-head", "Triceps lateral head", "Triceps brachii, lateral head", ["back"],
         "The outer head; drives hard when the arm stays at the side, as in pushdowns."),
        ("triceps-medial-head", "Triceps medial head", "Triceps brachii, medial head", ["back"],
         "The deep head, active in all elbow extension; reverse-grip (underhand) pushdowns bias it."),
    ],
    "forearms": [
        ("forearm-flexors", "Forearm flexors", "Wrist and finger flexors", ["front"],
         "The palm-side muscles that curl the wrist and grip; trained by palms-up wrist curls and finger curls."),
        ("forearm-extensors", "Forearm extensors", "Wrist and finger extensors", ["back"],
         "The back-of-forearm muscles that extend the wrist; trained by palms-down (reverse) wrist curls."),
        ("brachioradialis", "Brachioradialis", "Brachioradialis", ["front", "back"],
         "The thick muscle on the thumb side of the forearm; biased by neutral and overhand curls such as hammer and reverse curls."),
    ],
    "abs": [
        ("upper-abs", "Upper abs", "Rectus abdominis, upper portion", ["front"],
         "Biased by curling the ribcage toward the pelvis: crunches, cable crunches and machine crunches."),
        ("lower-abs", "Lower abs", "Rectus abdominis, lower portion", ["front"],
         "Biased by curling the pelvis up toward the ribs: hanging and lying leg raises and reverse crunches."),
    ],
    "quads": [
        ("rectus-femoris", "Rectus femoris", "Rectus femoris", ["front"],
         "The only quad head that also flexes the hip; best loaded with the hip flexed, as in seated leg extensions."),
        ("vastus-lateralis", "Vastus lateralis", "Vastus lateralis", ["front"],
         "The outer quad; every knee extension loads it, and wider stances lean on it slightly more."),
        ("vastus-medialis", "Vastus medialis", "Vastus medialis", ["front"],
         "The teardrop above the inner knee; loaded most near full knee extension and by narrow-stance work."),
    ],
    "calves": [
        ("gastrocnemius-medial", "Gastroc (medial head)", "Gastrocnemius, medial head", ["back", "front"],
         "The larger inner head of the upper calf; crosses the knee so straight-knee raises load it heavily — turning toes slightly outward (15–20°) biases it slightly more."),
        ("gastrocnemius-lateral", "Gastroc (lateral head)", "Gastrocnemius, lateral head", ["back"],
         "The outer head of the upper calf; crosses the knee so straight-knee raises load it heavily — turning toes slightly inward (15–20°) biases it slightly more."),
        ("soleus", "Soleus", "Soleus", ["back", "front"],
         "The deeper calf muscle under the gastrocnemius; with knees bent the gastroc goes slack, so seated raises isolate it."),
    ],
}

EMPH = {
    # chest
    "Barbell_Bench_Press_-_Medium_Grip": ["mid-chest"], "Dumbbell_Bench_Press": ["mid-chest"],
    "Dumbbell_Bench_Press_with_Neutral_Grip": ["mid-chest"], "Wide-Grip_Barbell_Bench_Press": ["mid-chest"],
    "Machine_Bench_Press": ["mid-chest"], "Leverage_Chest_Press": ["mid-chest"], "Smith_Machine_Bench_Press": ["mid-chest"],
    "Cable_Chest_Press": ["mid-chest"], "Standing_Cable_Chest_Press": ["mid-chest"], "Pushups": ["mid-chest"],
    "Butterfly": ["mid-chest"], "Dumbbell_Flyes": ["mid-chest"], "Flat_Bench_Cable_Flyes": ["mid-chest"],
    "Barbell_Incline_Bench_Press_-_Medium_Grip": ["upper-chest"], "Incline_Dumbbell_Press": ["upper-chest"],
    "Incline_Dumbbell_Bench_With_Palms_Facing_In": ["upper-chest"], "Leverage_Incline_Chest_Press": ["upper-chest"],
    "Smith_Machine_Incline_Bench_Press": ["upper-chest"], "Incline_Cable_Chest_Press": ["upper-chest"],
    "Decline_Push-Up": ["upper-chest"], "Push-Ups_With_Feet_Elevated": ["upper-chest"],
    "Incline_Dumbbell_Flyes": ["upper-chest"], "Incline_Cable_Flye": ["upper-chest"], "Low_Cable_Crossover": ["upper-chest"],
    "Decline_Barbell_Bench_Press": ["lower-chest"], "Decline_Dumbbell_Bench_Press": ["lower-chest"],
    "Dips_-_Chest_Version": ["lower-chest"], "Cable_Crossover": ["lower-chest"], "Decline_Dumbbell_Flyes": ["lower-chest"],
    "Incline_Push-Up": ["lower-chest"],
    "Dips_-_Triceps_Version": ["lower-chest"], "Dip_Machine": ["lower-chest"],
    "Front_Dumbbell_Raise": ["upper-chest"], "Front_Cable_Raise": ["upper-chest"], "Barbell_Shoulder_Press": ["upper-chest"],
    # biceps
    "Incline_Dumbbell_Curl": ["biceps-long-head"], "Drag_Curl": ["biceps-long-head"], "Close-Grip_EZ_Bar_Curl": ["biceps-long-head"],
    "Preacher_Curl": ["biceps-short-head"], "Spider_Curl": ["biceps-short-head"], "Wide-Grip_Standing_Barbell_Curl": ["biceps-short-head"],
    "Machine_Preacher_Curls": ["biceps-short-head"], "One_Arm_Dumbbell_Preacher_Curl": ["biceps-short-head"],
    "Cable_Preacher_Curl": ["biceps-short-head"],
    "Hammer_Curls": ["brachialis", "brachioradialis"], "Cable_Hammer_Curls_-_Rope_Attachment": ["brachialis", "brachioradialis"],
    "Cross_Body_Hammer_Curl": ["brachialis"], "Zottman_Curl": ["brachialis", "brachioradialis"],
    "Reverse_Barbell_Curl": ["brachioradialis", "brachialis"], "Reverse_Cable_Curl": ["brachioradialis", "brachialis"],
    "Standing_Dumbbell_Reverse_Curl": ["brachioradialis", "brachialis"],
    # triceps
    "Triceps_Pushdown_-_Rope_Attachment": ["triceps-lateral-head"], "Triceps_Pushdown": ["triceps-lateral-head"],
    "Triceps_Pushdown_-_V-Bar_Attachment": ["triceps-lateral-head"], "Reverse_Grip_Triceps_Pushdown": ["triceps-medial-head"],
    "EZ-Bar_Skullcrusher": ["triceps-long-head"], "Triceps_Overhead_Extension_with_Rope": ["triceps-long-head"],
    "Standing_Dumbbell_Triceps_Extension": ["triceps-long-head"], "Standing_Overhead_Barbell_Triceps_Extension": ["triceps-long-head"],
    "Seated_Triceps_Press": ["triceps-long-head"], "Dumbbell_One-Arm_Triceps_Extension": ["triceps-long-head"],
    "Lying_Dumbbell_Tricep_Extension": ["triceps-long-head"],
    # forearms
    "Palms-Up_Barbell_Wrist_Curl_Over_A_Bench": ["forearm-flexors"], "Seated_Dumbbell_Palms-Up_Wrist_Curl": ["forearm-flexors"],
    "Finger_Curls": ["forearm-flexors"], "Cable_Wrist_Curl": ["forearm-flexors"],
    "Palms-Down_Wrist_Curl_Over_A_Bench": ["forearm-extensors"], "Seated_Dumbbell_Palms-Down_Wrist_Curl": ["forearm-extensors"],
    # abs
    "Cable_Crunch": ["upper-abs"], "Crunches": ["upper-abs"], "Decline_Crunch": ["upper-abs"], "Ab_Crunch_Machine": ["upper-abs"],
    "Rope_Crunch": ["upper-abs"], "Kneeling_Cable_Crunch_With_Alternating_Oblique_Twists": ["upper-abs"],
    "Hanging_Leg_Raise": ["lower-abs"], "Knee_Hip_Raise_On_Parallel_Bars": ["lower-abs"], "Flat_Bench_Lying_Leg_Raise": ["lower-abs"],
    "Reverse_Crunch": ["lower-abs"], "Cable_Reverse_Crunch": ["lower-abs"],
    # quads
    "Leg_Extensions": ["rectus-femoris"], "Single-Leg_Leg_Extension": ["rectus-femoris"],
    "Narrow_Stance_Leg_Press": ["vastus-medialis"], "Dumbbell_Step_Ups": ["vastus-medialis"],
    "Wide_Stance_Barbell_Squat": ["vastus-lateralis"],
    # calves
    "Standing_Calf_Raises": ["gastrocnemius-medial", "gastrocnemius-lateral"],
    "Standing_Barbell_Calf_Raise": ["gastrocnemius-medial", "gastrocnemius-lateral"],
    "Standing_Dumbbell_Calf_Raise": ["gastrocnemius-medial", "gastrocnemius-lateral"],
    "Smith_Machine_Calf_Raise": ["gastrocnemius-medial", "gastrocnemius-lateral"],
    "Calf_Press_On_The_Leg_Press_Machine": ["gastrocnemius-medial", "gastrocnemius-lateral"],
    "Calf_Press": ["gastrocnemius-medial", "gastrocnemius-lateral"],
    "Seated_Calf_Raise": ["soleus"], "Barbell_Seated_Calf_Raise": ["soleus"], "Dumbbell_Seated_One-Leg_Calf_Raise": ["soleus"],
}
