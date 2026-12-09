/* Beginner-first companions: clinical facts remain in the core lesson.
 Every analogy is explicitly a simplification; do not use as clinical prediction. */
const LESSON_COMPANIONS={
  "Flow, pressure, and perfusion": {
    "plain": "Blood pressure is the force pushing on artery walls. Blood flow is how much blood actually moves. Organ perfusion means enough oxygen-rich blood reaches tissues. A patient can have a reasonable pressure but still have weak flow.",
    "analogy": "Think of a garden hose: pressure at the faucet is not the same as water reaching the flowers. Partly closing the nozzle can increase pressure while less water gets through. A vasopressor may increase pressure by narrowing vessels, but that alone doesn't prove organ blood flow improved.",
    "example": "If the heart beats 80 times/minute and pumps 70 mL each beat, cardiac output is 80 × 70 = 5,600 mL/min = 5.6 L/min. If stroke volume falls to 35 mL with the same heart rate, cardiac output falls to 2.8 L/min.",
    "bedside": "Look beyond MAP: assess mentation, capillary refill, urine output, temperature of extremities, lactate trends and the broader patient picture.",
    "terms": [
      "HR",
      "SV",
      "CO",
      "CI",
      "MAP",
      "SVR",
      "CVP",
      "L/min",
      "mL",
      "mmHg"
    ]
  },
  "Preload, afterload and the Frank–Starling relationship": {
    "plain": "Preload describes how stretched the heart muscle is just before it contracts. Afterload is the resistance or load the ventricle pumps against. Contractility is how strongly the muscle squeezes at a given loading condition.",
    "analogy": "Imagine a water balloon connected to a pump. Filling the pump chamber a bit more can help the next push, but overfilling doesn't keep improving output. A narrower outlet makes the pump work harder. The analogy breaks down because living heart muscle changes its force and shape.",
    "example": "An illustrative patient has stroke volume of 45 mL. A passive leg raise temporarily increases venous return and a real-time measured stroke volume rises to 52 mL: that is about a 16% increase. This suggests volume responsiveness in that test, but fluid tolerance and clinical indication still need assessment.",
    "bedside": "Ask two different questions: would more filling increase forward flow, and would giving fluid cause harm such as pulmonary edema or venous congestion?",
    "terms": [
      "SV",
      "CVP",
      "PAOP",
      "LV",
      "RV",
      "PVR"
    ]
  },
  "Swan–Ganz and oxygen delivery": {
    "plain": "A pulmonary artery catheter measures pressures in right-sided heart and pulmonary circulation and may measure cardiac output and mixed venous oxygen saturation. These numbers help distinguish problems in flow, filling and oxygen transport.",
    "analogy": "Think of multiple gauges along a plumbing system. A pressure gauge tells you what happens at that location, but not automatically why: a blocked downstream pipe and a failing pump can both alter the reading. You still need waveforms and clinical context.",
    "example": "If hemoglobin is 10 g/dL, arterial oxygen saturation is 98%, and PaO₂ is 90 mmHg, arterial oxygen content is approximately 1.34 × 10 × 0.98 + 0.003 × 90 = 13.4 mL oxygen/dL blood. At cardiac output 5 L/min, oxygen delivery is about 670 mL/min.",
    "bedside": "A normal SpO₂ can coexist with inadequate oxygen delivery if hemoglobin or cardiac output is low. Confirm catheter tracing and position before trusting a number.",
    "terms": [
      "PA",
      "PAOP",
      "CVP",
      "CO",
      "SvO2",
      "SvO₂",
      "DO2",
      "DO₂",
      "CaO2",
      "CaO₂",
      "SaO2",
      "SaO₂",
      "PaO2",
      "PaO₂",
      "Hb",
      "g/dL",
      "mL/dL"
    ]
  },
  "Four major shock mechanisms": {
    "plain": "Shock is inadequate circulation or oxygen use at the tissue level. The main patterns are too little circulating volume, a failing heart pump, obstructed blood flow, or severely dilated vessels. More than one may occur together.",
    "analogy": "Picture a municipal water system: hypovolemic shock is an almost-empty reservoir; cardiogenic shock is a damaged pump; obstructive shock is a blockage; distributive shock is piping that has become too wide to maintain suitable pressure.",
    "example": "A patient with sepsis has MAP 55 mmHg, warm extremities and evidence of organ dysfunction. Vasodilation may be important, but sepsis-associated myocardial depression could also reduce cardiac output. The exam and measured response help distinguish the mixture.",
    "bedside": "Do not classify shock from one blood-pressure reading. Reassess perfusion, volume, cardiac function and the likely cause.",
    "terms": [
      "MAP",
      "CO",
      "SVR",
      "CVP",
      "L/min"
    ]
  },
  "Sepsis and vasopressor fundamentals": {
    "plain": "Sepsis is life-threatening organ dysfunction from an abnormal response to infection. Septic shock involves profound circulatory/metabolic abnormalities. Vasopressors raise vascular tone; they do not treat infection itself.",
    "analogy": "Imagine firefighters and a damaged water-main system. Antibiotics and source control address the fire and the leak. Vasopressors adjust pipe tone to maintain pressure; fluids may help when filling is truly inadequate. Fixing only the pressure gauge is not enough.",
    "example": "Suppose MAP rises from 55 to 68 mmHg after vasopressor support. That is evidence the pressure improved, not proof that perfusion is adequate: check mental status, extremities, urine output and lactate trajectory alongside bedside assessment.",
    "bedside": "Treatment includes timely recognition, antimicrobials, source control and individualized hemodynamic support according to current protocols.",
    "terms": [
      "MAP",
      "SVR",
      "CO",
      "V1",
      "mL"
    ]
  },
  "Vasoactive receptor map": {
    "plain": "Vasoactive drugs change blood-vessel tone, heart rate or contraction strength. Receptors are molecular switches on cells; different drugs activate different switches.",
    "analogy": "Imagine three controls on a circulation console: alpha-1 mainly tightens blood vessels, beta-1 increases cardiac stimulation, and beta-2 tends to relax some smooth muscles. Vasopressin V1 is a separate vascular switch. Real drugs often turn several controls at once.",
    "example": "Norepinephrine strongly increases alpha-1 activity, often raising SVR and MAP. Dobutamine more strongly supports contractility but may lower SVR through beta-2 activity, so increased cardiac output does not guarantee increased pressure.",
    "bedside": "Instead of memorizing that a drug 'raises BP,' predict what could happen to HR, SV, CO, SVR and oxygen demand—and monitor for unwanted effects.",
    "terms": [
      "MAP",
      "SVR",
      "HR",
      "SV",
      "CO",
      "V1",
      "BP"
    ]
  },
  "Analgesia, sedation and paralysis": {
    "plain": "Analgesia reduces pain. Sedation reduces wakefulness or agitation. Neuromuscular blockade causes muscle paralysis. These are different effects; paralysis cannot tell you whether someone feels pain.",
    "analogy": "Imagine three separate switches: a pain-relief switch, a consciousness/drowsiness switch, and a movement switch. Turning off movement does not automatically turn off pain or awareness.",
    "example": "A patient receiving a paralytic cannot squeeze a hand or show usual behavioral pain cues. The team still needs an analgesia/sedation strategy and appropriate monitoring, including objective measures when appropriate.",
    "bedside": "Use defined pain, sedation and delirium targets; examine changes in hemodynamics, ventilation and the actual clinical indication.",
    "terms": [
      "RASS",
      "CPOT",
      "BPS",
      "NMBA"
    ]
  },
  "Peak vs plateau pressure": {
    "plain": "Peak airway pressure is the highest pressure during inspiration while gas is moving. Plateau pressure is measured after a brief inspiratory pause in a passive patient and approximates elastic pressure. The difference can suggest airway resistance.",
    "analogy": "Think of blowing through a straw into a balloon. While air flows, pressure is needed to overcome both the straw's resistance and balloon stiffness. When airflow stops, the pressure more closely reflects the balloon's stretch.",
    "example": "A ventilator shows peak pressure 35 cmH₂O and plateau pressure 22 cmH₂O. The 13 cmH₂O gap suggests a significant resistive contribution at that flow. If both pressures rise together, reduced compliance may contribute.",
    "bedside": "Consider tube obstruction, secretions, bronchospasm, flow settings, patient effort and inspiratory hold technique—not just one number.",
    "terms": [
      "PIP",
      "Pplat",
      "PEEP",
      "Vt",
      "VT",
      "cmH2O",
      "cmH₂O"
    ]
  },
  "PEEP, driving pressure and oxygenation": {
    "plain": "PEEP is pressure intentionally maintained at end-exhalation. It helps keep susceptible air spaces open. Driving pressure is the pressure rise above PEEP required to deliver tidal volume during passive conditions.",
    "analogy": "Think of keeping a partially deflated balloon slightly inflated between breaths. Opening it completely from flat each time may take more effort; too much inflation, however, can overstretch it and impair circulation.",
    "example": "If plateau pressure is 26 cmH₂O and PEEP is 10 cmH₂O, the driving pressure is approximately 16 cmH₂O. If compliance falls while tidal volume stays fixed, driving pressure increases.",
    "bedside": "Balance oxygenation with lung mechanics, hemodynamics and patient effort. More PEEP can recruit alveoli or overdistend lung regions depending on the patient.",
    "terms": [
      "PEEP",
      "Pplat",
      "VT",
      "Vt",
      "ARDS",
      "SpO2",
      "SpO₂",
      "FiO2",
      "FiO₂",
      "cmH2O"
    ]
  },
  "A four-step ABG approach": {
    "plain": "An arterial blood gas gives information about blood acidity and the two main acid-base contributors: respiratory CO₂ and metabolic bicarbonate. The pH tells you whether the blood is acidemic or alkalemic, but not by itself why.",
    "analogy": "Think of a balance scale: carbon dioxide acts on the acid side, while bicarbonate is the buffering/base side. The lungs adjust CO₂ comparatively quickly; the kidneys regulate bicarbonate on a longer timescale.",
    "example": "An ABG shows pH 7.29, PaCO₂ 55 mmHg and HCO₃⁻ 25 mEq/L. The patient is acidemic, PaCO₂ is elevated, and bicarbonate is near the usual range: this points toward a primary respiratory acidosis; then assess expected compensation and clinical cause.",
    "bedside": "Go in order: pH, PaCO₂, bicarbonate, expected compensation/oxygenation. Mixed disorders and timing need additional analysis.",
    "terms": [
      "ABG",
      "pH",
      "PaCO2",
      "PaCO₂",
      "HCO3",
      "HCO₃⁻",
      "PaO2",
      "PaO₂",
      "mEq/L",
      "mmHg"
    ]
  },
  "First hours after cardiac surgery": {
    "plain": "After cardiac surgery the priorities include cardiac output, rhythm, bleeding, ventilation and organ perfusion. A low blood pressure may reflect bleeding, vasodilation, pump dysfunction or an obstructive process.",
    "analogy": "Imagine a newly repaired engine connected to a fluid circuit: leaks, electrical timing problems and an underperforming pump can each reduce output. You check the whole system rather than turning one knob blindly.",
    "example": "Suppose the postoperative patient becomes hypotensive and tachycardic with increasing chest drainage. Consider hemorrhage and review perfusion, drainage trends, labs and the surgical plan. If drainage abruptly stops with worsening shock, an obstructive problem also requires urgent evaluation.",
    "bedside": "Escalate rapidly and assess rhythm, hemodynamics, drains, oxygenation and surgical-specific protocols.",
    "terms": [
      "CABG",
      "CO",
      "CI",
      "MAP",
      "CVP",
      "SVR",
      "ECG",
      "mL/h"
    ]
  },
  "How common support devices work": {
    "plain": "Mechanical circulatory support devices help move blood when the native heart cannot provide sufficient forward flow. Different devices support different chambers and alter afterload or unloading in different ways.",
    "analogy": "Think of adding an assisting pump to a damaged hydraulic circuit. Some devices push blood through a bypass route; others move blood in series with the native system. Each changes which parts of the circuit still depend on the heart.",
    "example": "For example, a device can improve measured arterial flow while the native left ventricle still has filling, distention or valve-opening concerns. Device output and patient perfusion must be interpreted together.",
    "bedside": "Learn the direction of blood flow, cannula position, preload dependence, alarms and complications for each specific device and follow local competency requirements.",
    "terms": [
      "IABP",
      "Impella",
      "ECMO",
      "VA-ECMO",
      "LV",
      "RV",
      "MAP"
    ]
  },
  "Hemorrhage and coagulopathy": {
    "plain": "Hemorrhage reduces circulating volume and oxygen-carrying capacity. Coagulopathy means the clotting system is not functioning normally; it can involve platelet number/function, clotting proteins and fibrin breakdown.",
    "analogy": "Imagine patching a leaking pipe. Platelets provide an initial plug; clotting factors build a reinforcing mesh. If there are too few materials or the mesh breaks down, the leak continues even after replacing some water.",
    "example": "A bleeding patient can have falling blood pressure and rising heart rate, but early vital signs may be compensated. Blood loss also decreases hemoglobin and oxygen delivery; trending bleeding and perfusion matters.",
    "bedside": "Prioritize hemorrhage control, appropriate resuscitation and protocol-guided evaluation of platelet, fibrinogen and coagulation function.",
    "terms": [
      "INR",
      "PT",
      "aPTT",
      "Hb",
      "Hgb",
      "PLT",
      "MAP",
      "mL"
    ]
  },
  "CRRT explained": {
    "plain": "Continuous renal replacement therapy slowly removes solutes and fluid in critically ill patients who need kidney support. The machine circulates blood through a filter, but fluid removal and toxin clearance are separate goals.",
    "analogy": "Think of a continuous water filter plus a controlled drain. The filter clears dissolved waste; the drain changes total fluid volume. They are related but independently monitored and prescribed.",
    "example": "If the machine is set to remove a net 50 mL/h for 8 hours and actually runs uninterrupted, net removal would be about 400 mL. This does not tell you the solute clearance; effluent, access and downtime matter.",
    "bedside": "Track access pressures, circuit function, fluid balance, electrolytes, anticoagulation and how much therapy was actually delivered.",
    "terms": [
      "CRRT",
      "CVVH",
      "CVVHD",
      "CVVHDF",
      "UF",
      "mL/h",
      "mL/kg/h"
    ]
  },
  "Cerebral perfusion and ICP": {
    "plain": "Intracranial pressure is pressure inside the skull. Cerebral perfusion pressure is a simplified pressure difference used to estimate the force driving blood into the brain.",
    "analogy": "Imagine an enclosed garden hose inside a rigid box. If surrounding pressure rises, the pressure difference available to push water through the hose shrinks even when the inlet pressure stays unchanged.",
    "example": "If MAP is 85 mmHg and ICP is 20 mmHg, calculated CPP = 85 − 20 = 65 mmHg. This arithmetic is straightforward, but the appropriate clinical target depends on injury type and specialist protocols.",
    "bedside": "Interpret neurologic examination and monitoring together; avoid assuming a single CPP value proves cerebral blood flow is adequate.",
    "terms": [
      "ICP",
      "CPP",
      "MAP",
      "mmHg"
    ]
  },
  "Sudden deterioration: a structured response": {
    "plain": "Clinical deterioration often begins with a change in airway, breathing, circulation or neurologic function. A consistent sequence helps prevent a frightening situation from turning into missed priorities.",
    "analogy": "Think of a pilot working through a safety checklist: address immediate threats first, call for assistance, then use data to investigate the cause. The checklist organizes thinking; it never replaces judgment.",
    "example": "A patient suddenly becomes hypoxic and hypotensive. Assess airway patency and ventilation, verify oxygen delivery and monitoring, call for help, assess circulation, and identify reversible causes while following the team's emergency protocol.",
    "bedside": "Reassess after every intervention. Use the team's emergency response process rather than delaying escalation to complete a study checklist.",
    "terms": [
      "ABCDE",
      "SpO2",
      "SpO₂",
      "MAP",
      "ECG",
      "ETCO2",
      "EtCO₂"
    ]
  },
  "Oxygen delivery is more than saturation": {
    "plain": "Oxygen saturation tells you the percentage of available hemoglobin-binding sites occupied by oxygen. Oxygen delivery also depends on how much hemoglobin exists and how much blood the heart pumps.",
    "analogy": "Imagine a fleet of delivery trucks: SpO₂ describes how full the trucks are, hemoglobin describes how many trucks exist, and cardiac output describes how many trips they make each minute. Full trucks cannot deliver enough if there are too few trucks or too little traffic.",
    "example": "At hemoglobin 7 g/dL and saturation 98%, arterial oxygen content can still be far lower than at hemoglobin 14 g/dL with the same saturation. At the same cardiac output, calculated oxygen delivery is roughly halved, before other factors.",
    "bedside": "Think about hemoglobin, circulation, extraction and oxygen consumption—not SpO₂ in isolation.",
    "terms": [
      "SpO2",
      "SpO₂",
      "SaO2",
      "SaO₂",
      "CaO2",
      "CaO₂",
      "CO",
      "DO2",
      "DO₂",
      "Hb"
    ]
  }
};
const MEDICAL_GLOSSARY={
  "HR": [
    "Heart rate",
    "Heartbeats each minute",
    "beats/min"
  ],
  "SV": [
    "Stroke volume",
    "Blood ejected by one ventricle per beat",
    "mL/beat"
  ],
  "CO": [
    "Cardiac output",
    "Blood pumped by a ventricle per minute: HR × SV",
    "L/min"
  ],
  "CI": [
    "Cardiac index",
    "Cardiac output adjusted for body surface area",
    "L/min/m²"
  ],
  "MAP": [
    "Mean arterial pressure",
    "Average arterial driving pressure across a heart cycle",
    "mmHg"
  ],
  "SVR": [
    "Systemic vascular resistance",
    "Estimated opposition to blood flow through systemic vessels",
    "dyn·s/cm⁵"
  ],
  "PVR": [
    "Pulmonary vascular resistance",
    "Estimated opposition to flow through pulmonary vessels",
    "Wood units or dyn·s/cm⁵"
  ],
  "CVP": [
    "Central venous pressure",
    "Pressure measured near the right atrium; not by itself a fluid-responsiveness test",
    "mmHg"
  ],
  "PAOP": [
    "Pulmonary artery occlusion pressure",
    "Pressure measured when a pulmonary artery catheter is appropriately wedged",
    "mmHg"
  ],
  "LV": [
    "Left ventricle",
    "Heart chamber pumping oxygenated blood into the systemic circulation",
    ""
  ],
  "RV": [
    "Right ventricle",
    "Heart chamber pumping blood into the pulmonary circulation",
    ""
  ],
  "PA": [
    "Pulmonary artery",
    "Vessel carrying blood from the right ventricle to the lungs",
    ""
  ],
  "SvO2": [
    "Mixed venous oxygen saturation",
    "Oxygen saturation of blood sampled from the pulmonary artery",
    "%"
  ],
  "SvO₂": [
    "Mixed venous oxygen saturation",
    "Oxygen saturation of blood sampled from the pulmonary artery",
    "%"
  ],
  "DO2": [
    "Oxygen delivery",
    "Oxygen carried to systemic tissues per unit time",
    "mL/min"
  ],
  "DO₂": [
    "Oxygen delivery",
    "Oxygen carried to systemic tissues per unit time",
    "mL/min"
  ],
  "CaO2": [
    "Arterial oxygen content",
    "Total oxygen contained in a volume of arterial blood",
    "mL O₂/dL blood"
  ],
  "CaO₂": [
    "Arterial oxygen content",
    "Total oxygen contained in a volume of arterial blood",
    "mL O₂/dL blood"
  ],
  "SaO2": [
    "Arterial oxygen saturation",
    "Percentage of arterial hemoglobin binding sites occupied by oxygen",
    "%"
  ],
  "SaO₂": [
    "Arterial oxygen saturation",
    "Percentage of arterial hemoglobin binding sites occupied by oxygen",
    "%"
  ],
  "PaO2": [
    "Arterial partial pressure of oxygen",
    "Pressure exerted by dissolved oxygen in arterial blood",
    "mmHg"
  ],
  "PaO₂": [
    "Arterial partial pressure of oxygen",
    "Pressure exerted by dissolved oxygen in arterial blood",
    "mmHg"
  ],
  "Hb": [
    "Hemoglobin",
    "Oxygen-carrying protein in red blood cells",
    "g/dL"
  ],
  "Hgb": [
    "Hemoglobin",
    "Oxygen-carrying protein in red blood cells",
    "g/dL"
  ],
  "BP": [
    "Blood pressure",
    "Pressure exerted by blood within arteries",
    "mmHg"
  ],
  "V1": [
    "Vasopressin type-1 receptor",
    "Receptor on vascular smooth muscle involved in vasoconstriction",
    ""
  ],
  "RASS": [
    "Richmond Agitation–Sedation Scale",
    "Assessment scale for agitation and sedation depth",
    "−5 to +4"
  ],
  "CPOT": [
    "Critical-Care Pain Observation Tool",
    "Behavior-based pain assessment for patients unable to self-report",
    ""
  ],
  "BPS": [
    "Behavioral Pain Scale",
    "Observational pain tool for selected critically ill patients",
    ""
  ],
  "NMBA": [
    "Neuromuscular blocking agent",
    "Drug that produces paralysis without necessarily providing analgesia or hypnosis",
    ""
  ],
  "PIP": [
    "Peak inspiratory pressure",
    "Highest inspiratory airway pressure while gas is flowing",
    "cmH₂O"
  ],
  "Pplat": [
    "Plateau pressure",
    "Inspiratory airway pressure after flow stops in a passive patient",
    "cmH₂O"
  ],
  "PEEP": [
    "Positive end-expiratory pressure",
    "Pressure remaining in the airway at end exhalation",
    "cmH₂O"
  ],
  "VT": [
    "Tidal volume",
    "Gas volume delivered per ventilator breath",
    "mL"
  ],
  "Vt": [
    "Tidal volume",
    "Gas volume delivered per ventilator breath",
    "mL"
  ],
  "ARDS": [
    "Acute respiratory distress syndrome",
    "Severe inflammatory lung injury causing impaired oxygenation",
    ""
  ],
  "SpO2": [
    "Peripheral oxygen saturation",
    "Pulse-oximeter estimate of hemoglobin oxygen saturation",
    "%"
  ],
  "SpO₂": [
    "Peripheral oxygen saturation",
    "Pulse-oximeter estimate of hemoglobin oxygen saturation",
    "%"
  ],
  "FiO2": [
    "Fraction of inspired oxygen",
    "Oxygen concentration in delivered breathing gas",
    "0.21–1.0 or %"
  ],
  "FiO₂": [
    "Fraction of inspired oxygen",
    "Oxygen concentration in delivered breathing gas",
    "0.21–1.0 or %"
  ],
  "ABG": [
    "Arterial blood gas",
    "Blood test measuring pH, carbon dioxide and oxygen pressures; bicarbonate may be calculated",
    ""
  ],
  "pH": [
    "Acidity scale",
    "Measure of hydrogen ion activity; lower values indicate greater acidity",
    ""
  ],
  "PaCO2": [
    "Arterial partial pressure of carbon dioxide",
    "Measure of dissolved carbon dioxide pressure in arterial blood",
    "mmHg"
  ],
  "PaCO₂": [
    "Arterial partial pressure of carbon dioxide",
    "Measure of dissolved carbon dioxide pressure in arterial blood",
    "mmHg"
  ],
  "HCO3": [
    "Bicarbonate",
    "Major blood buffer, usually reported in mEq/L",
    "mEq/L"
  ],
  "HCO₃⁻": [
    "Bicarbonate",
    "Major blood buffer, usually reported in mEq/L",
    "mEq/L"
  ],
  "CABG": [
    "Coronary artery bypass grafting",
    "Heart surgery creating new routes around blocked coronary arteries",
    ""
  ],
  "ECG": [
    "Electrocardiogram",
    "Electrical recording of cardiac rhythm and conduction",
    ""
  ],
  "IABP": [
    "Intra-aortic balloon pump",
    "Mechanical device assisting circulation by timed balloon inflation/deflation",
    ""
  ],
  "Impella": [
    "Impella device",
    "Temporary catheter-based mechanical heart pump; capabilities depend on model",
    ""
  ],
  "ECMO": [
    "Extracorporeal membrane oxygenation",
    "External circuit that exchanges gases and may support blood flow",
    ""
  ],
  "VA-ECMO": [
    "Venoarterial extracorporeal membrane oxygenation",
    "Circuit providing gas exchange and circulatory support",
    ""
  ],
  "INR": [
    "International normalized ratio",
    "Standardized measure based on prothrombin time",
    "ratio"
  ],
  "PT": [
    "Prothrombin time",
    "Lab test of selected clotting pathways",
    "seconds"
  ],
  "aPTT": [
    "Activated partial thromboplastin time",
    "Clotting test used in selected heparin monitoring protocols",
    "seconds"
  ],
  "PLT": [
    "Platelet count",
    "Number of circulating platelets",
    "platelets/µL"
  ],
  "CRRT": [
    "Continuous renal replacement therapy",
    "Slow continuous extracorporeal kidney support",
    ""
  ],
  "CVVH": [
    "Continuous venovenous hemofiltration",
    "CRRT primarily using convection for solute clearance",
    ""
  ],
  "CVVHD": [
    "Continuous venovenous hemodialysis",
    "CRRT primarily using diffusion for solute clearance",
    ""
  ],
  "CVVHDF": [
    "Continuous venovenous hemodiafiltration",
    "CRRT combining diffusion and convection",
    ""
  ],
  "UF": [
    "Ultrafiltration",
    "Fluid removed across a filter membrane",
    "mL/h"
  ],
  "ICP": [
    "Intracranial pressure",
    "Pressure within the skull",
    "mmHg"
  ],
  "CPP": [
    "Cerebral perfusion pressure",
    "Calculated as mean arterial pressure minus intracranial pressure",
    "mmHg"
  ],
  "ABCDE": [
    "Airway, Breathing, Circulation, Disability, Exposure",
    "Common structured emergency assessment order",
    ""
  ],
  "ETCO2": [
    "End-tidal carbon dioxide",
    "CO₂ at end exhalation, used to assess ventilation/perfusion trends",
    "mmHg"
  ],
  "EtCO₂": [
    "End-tidal carbon dioxide",
    "CO₂ at end exhalation, used to assess ventilation/perfusion trends",
    "mmHg"
  ],
  "mL": [
    "Milliliter",
    "One-thousandth of a liter",
    "volume"
  ],
  "L/min": [
    "Liters per minute",
    "Volume flow per minute",
    "flow"
  ],
  "mL/h": [
    "Milliliters per hour",
    "Volume flow per hour",
    "flow"
  ],
  "mL/kg/h": [
    "Milliliters per kilogram per hour",
    "Weight-adjusted volume flow rate",
    ""
  ],
  "mEq/L": [
    "Milliequivalents per liter",
    "Concentration unit accounting for ion charge",
    ""
  ],
  "g/dL": [
    "Grams per deciliter",
    "Mass of a substance per 100 mL",
    ""
  ],
  "mL/dL": [
    "Milliliters per deciliter",
    "Volume per 100 mL",
    ""
  ],
  "mmHg": [
    "Millimeters of mercury",
    "Pressure unit",
    ""
  ],
  "cmH2O": [
    "Centimeters of water",
    "Airway pressure unit",
    ""
  ],
  "cmH₂O": [
    "Centimeters of water",
    "Airway pressure unit",
    ""
  ]
};
