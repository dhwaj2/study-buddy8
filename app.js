/* ============================================================
   STUDY HUB v3 — No API Keys Required
   Quiz (Procedural) · YouTube Videos · Planner · Notes
   ============================================================ */
(function(){
'use strict';

const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const LS={
  get(k,d=null){try{const v=localStorage.getItem('sh3_'+k);return v?JSON.parse(v):d}catch{return d}},
  set(k,v){localStorage.setItem('sh3_'+k,JSON.stringify(v))},
  rm(k){localStorage.removeItem('sh3_'+k)}
};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const todayStr=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const esc=s=>{const d=document.createElement('div');d.textContent=s;return d.innerHTML};
const debounce=(fn,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms)}};

// ============================================================
// NAV + THEME
// ============================================================
const Nav=(()=>{
  function init(){
    $$('.nav-item').forEach(b=>b.addEventListener('click',()=>{
      $$('.nav-item').forEach(x=>x.classList.remove('active'));
      b.classList.add('active');
      $$('.panel').forEach(p=>p.classList.remove('active'));
      const t=$('#'+b.dataset.panel);if(t)t.classList.add('active');
    }));
    const saved=LS.get('theme','black');
    applyTheme(saved);
    $('#theme-toggle').addEventListener('click',()=>{
      const cur=document.documentElement.getAttribute('data-theme');
      applyTheme(cur==='black'?'white':'black');
    });
    document.addEventListener('click',e=>{if(e.target.classList.contains('modal'))e.target.classList.remove('open')});
    document.addEventListener('keydown',e=>{
      if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
      if(e.key==='Escape')$$('.modal.open').forEach(m=>m.classList.remove('open'));
    });
  }
  function applyTheme(t){
    document.documentElement.setAttribute('data-theme',t);LS.set('theme',t);
    $('#theme-icon').textContent=t==='black'?'🌙':'☀️';
    $('#theme-label').textContent=t==='black'?'Switch to White':'Switch to Black';
  }
  function openModal(id){$('#'+id).classList.add('open')}
  function closeModal(id){$('#'+id).classList.remove('open')}
  return{init,openModal,closeModal};
})();

// ============================================================
// QUIZ ARENA — Procedural Generation (No API Key)
// ============================================================
const Quiz=(()=>{
  let progress=LS.get('quiz_prog',{}); // { "math_1": { score: 45, total: 50 }, ... }
  let streak=LS.get('quiz_streak',{date:'',count:0});
  let activeFilter='math';
  const NUM_QUIZZES=40;

  // Deterministic seeded random number generator for reproducibility across sessions/quizzes
  function seededRandom(seed) {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  }

  // Shuffle array using a deterministic seed so Quiz 1 always has the same questions for a user, but different from Quiz 2.
  function shuffleSeeded(array, seed) {
    const arr = [...array];
    let m = arr.length, t, i;
    let s = seed;
    while (m) {
      i = Math.floor(seededRandom(s++) * m--);
      t = arr[m];
      arr[m] = arr[i];
      arr[i] = t;
    }
    return arr;
  }

  const QUIZ_BANKS = {
    physics: [
      {q: "Which equation describes the time-evolution of a quantum state?", a: "Schrödinger equation", dist: ["Dirac equation", "Maxwell equations", "Klein-Gordon equation"], expl: "The Schrödinger equation governs the wave function of a non-relativistic quantum system."},
      {q: "In general relativity, what tensor describes the local spacetime curvature?", a: "Riemann curvature tensor", dist: ["Metric tensor", "Stress-energy tensor", "Ricci scalar"], expl: "The Riemann curvature tensor is a 4th-rank tensor that determines local curvature and geodesic deviation."},
      {q: "What is the commutator [x, p] in quantum mechanics?", a: "iℏ", dist: ["0", "ℏ/2", "-iℏ"], expl: "The canonical commutation relation states that [x, p] = iℏ, establishing the Heisenberg uncertainty principle."},
      {q: "Which law states that the divergence of the magnetic field is zero?", a: "Gauss's law for magnetism", dist: ["Ampère's law", "Faraday's law", "Coulomb's law"], expl: "Gauss's law for magnetism (∇ · B = 0) implies that magnetic monopoles do not exist."},
      {q: "What is the partition function Z used for in statistical mechanics?", a: "Calculating thermodynamic variables", dist: ["Solving the wave equation", "Determining quantum entanglement", "Measuring spacetime interval"], expl: "The partition function is the sum over all microstates, used to calculate free energy, entropy, and average energy."},
      {q: "What particle mediates the strong nuclear force?", a: "Gluon", dist: ["W Boson", "Photon", "Z Boson"], expl: "Gluons hold quarks together within hadrons by mediating the strong force (color interaction)."},
      {q: "In special relativity, what is the invariant spacetime interval ds²?", a: "-c²dt² + dx² + dy² + dz²", dist: ["c²dt² + dx² + dy² + dz²", "-c²dt² - dx² - dy² - dz²", "dx² + dy² + dz²"], expl: "The Minkowski metric defines the invariant spacetime interval as ds² = -c²dt² + dx² + dy² + dz²."},
      {q: "What theorem relates continuous symmetries to conserved quantities?", a: "Noether's theorem", dist: ["Bell's theorem", "Wick's theorem", "Bloch's theorem"], expl: "Noether's theorem states that every differentiable symmetry of a physical action corresponds to a conservation law."},
      {q: "What is the efficiency of a Carnot engine operating between temperatures Tc and Th?", a: "1 - Tc/Th", dist: ["Tc/Th", "1 - Th/Tc", "Th/Tc - 1"], expl: "Carnot efficiency is defined as η = 1 - Tc/Th, where temperatures are in Kelvin."},
      {q: "Which quantum effect describes the tunneling of a particle through a potential barrier?", a: "Quantum Tunneling", dist: ["Photoelectric Effect", "Compton Scattering", "Zeeman Effect"], expl: "Quantum tunneling allows particles to cross classically forbidden potential energy barriers."},
      {q: "What is the term for the minimum energy required to remove an electron from a metal surface?", a: "Work function", dist: ["Binding energy", "Ionization energy", "Fermi energy"], expl: "The work function is the minimum thermodynamic work needed to extract an electron from a solid into a vacuum."},
      {q: "Which principle states that two identical fermions cannot occupy the same quantum state?", a: "Pauli exclusion principle", dist: ["Heisenberg uncertainty principle", "Hund's rule", "Aufbau principle"], expl: "The Pauli exclusion principle applies to fermions like electrons, precluding duplicate quantum numbers."},
      {q: "What physical constant represents the quantum of electromagnetic action?", a: "Planck's constant", dist: ["Boltzmann constant", "Fine structure constant", "Gravitational constant"], expl: "Planck's constant (h) is the fundamental constant of quantum mechanics linking frequency to energy."},
      {q: "What type of thermodynamic process occurs at constant volume?", a: "Isochoric process", dist: ["Isobaric process", "Isothermal process", "Adiabatic process"], expl: "An isochoric (or isovolumetric) process is one in which the volume of the closed system remains constant."},
      {q: "What is the velocity of an electron in the ground state of a hydrogen atom according to the Bohr model?", a: "αc", dist: ["c", "α²c", "c/α"], expl: "The ground state electron speed in the Bohr model is v = αc, where α is the fine-structure constant (~1/137) and c is the speed of light."}
    ],
    biology: [
      {q: "Which enzyme is responsible for unwinding DNA during replication?", a: "Helicase", dist: ["Ligase", "Polymerase", "Topoisomerase"], expl: "Helicase breaks the hydrogen bonds between the two DNA strands, unwinding them at the replication fork."},
      {q: "In the Krebs cycle, what is the 4-carbon acceptor molecule?", a: "Oxaloacetate", dist: ["Citrate", "Alpha-ketoglutarate", "Malate"], expl: "Oxaloacetate combines with Acetyl-CoA (2-carbon) to form Citrate (6-carbon), initiating the Krebs cycle."},
      {q: "What is the primary function of the CRISPR-Cas9 system in bacteria?", a: "Adaptive immunity against phages", dist: ["Protein folding", "ATP synthesis", "Translocation"], expl: "CRISPR-Cas9 acts as an adaptive immune defense system that cleaves foreign viral DNA based on guide RNA homology."},
      {q: "Which neurotransmitter is primarily inhibitory in the mammalian central nervous system?", a: "GABA", dist: ["Glutamate", "Dopamine", "Acetylcholine"], expl: "GABA (gamma-aminobutyric acid) is the chief inhibitory neurotransmitter in the mammalian CNS."},
      {q: "During translation, what binds to the A-site of the ribosome?", a: "Aminoacyl-tRNA", dist: ["mRNA", "Peptidyl-tRNA", "Release factor"], expl: "The incoming aminoacyl-tRNA carrying the next amino acid binds to the A-site of the ribosome."},
      {q: "What type of bond stabilizes the alpha-helix structure in proteins?", a: "Hydrogen bonds", dist: ["Disulfide bridges", "Ionic bonds", "Hydrophobic interactions"], expl: "Hydrogen bonds between the carbonyl oxygen and amine hydrogen of the polypeptide backbone stabilize the alpha-helix secondary structure."},
      {q: "Which cellular structure is responsible for the modification and sorting of proteins?", a: "Golgi apparatus", dist: ["Endoplasmic reticulum", "Lysosome", "Peroxisome"], expl: "The Golgi apparatus modifies, sorts, and packages proteins for secretion or delivery to other organelles."},
      {q: "What is the net yield of ATP from one molecule of glucose during anaerobic lactic acid fermentation?", a: "2 ATP", dist: ["4 ATP", "36 ATP", "38 ATP"], expl: "Fermentation yields only the 2 net ATP generated during glycolysis; it does not yield additional ATP."},
      {q: "Which class of plant hormones is primarily responsible for cell elongation and phototropism?", a: "Auxins", dist: ["Gibberellins", "Cytokinins", "Abscisic acid"], expl: "Auxins promote elongation in cells on the shaded side of a stem, causing the plant to bend toward light."},
      {q: "What is the evolutionary process whereby organisms not closely related independently evolve similar traits?", a: "Convergent evolution", dist: ["Divergent evolution", "Parallel evolution", "Adaptive radiation"], expl: "Convergent evolution results in analogous structures suited to similar ecological niches or environments."},
      {q: "Which organelle is the site of beta-oxidation of fatty acids in animal cells?", a: "Mitochondrion", dist: ["Lysosome", "Peroxisome", "Endoplasmic reticulum"], expl: "Beta-oxidation occurs primarily inside the mitochondrial matrix in animal cells, producing acetyl-CoA."},
      {q: "What type of selection favors extreme phenotypes at both ends of a spectrum over intermediate ones?", a: "Disruptive selection", dist: ["Directional selection", "Stabilizing selection", "Sexual selection"], expl: "Disruptive (or diversifying) selection favors both extremes, which can lead to speciation."},
      {q: "What is the primary role of the major histocompatibility complex (MHC)?", a: "Antigen presentation to T cells", dist: ["Antibody production", "Phagocytosis", "Complement activation"], expl: "MHC molecules present foreign peptide fragments to T cells to initiate an adaptive immune response."},
      {q: "Which enzyme catalyzes the transcription of DNA into messenger RNA?", a: "RNA Polymerase II", dist: ["DNA Polymerase III", "Reverse Transcriptase", "Primase"], expl: "RNA Polymerase II is responsible for transcribing protein-coding genes into pre-mRNA in eukaryotes."},
      {q: "What is the name of the process by which programmed cell death occurs in multicellular organisms?", a: "Apoptosis", dist: ["Necrosis", "Autophagy", "Mitosis"], expl: "Apoptosis is controlled, clean cell death essential for development and tissue homeostasis."}
    ],
    chemistry: [
      {q: "What does a negative Gibbs free energy (ΔG) indicate?", a: "Spontaneous reaction", dist: ["Non-spontaneous reaction", "Equilibrium", "Endothermic reaction"], expl: "A negative ΔG means a reaction is thermodynamically favorable (spontaneous) under constant temperature and pressure."},
      {q: "According to Molecular Orbital Theory, what is the bond order of O2?", a: "2", dist: ["1", "3", "1.5"], expl: "Oxygen has 8 bonding electrons and 4 antibonding electrons: (8 - 4) / 2 = 2, indicating a double bond."},
      {q: "Which principle states that a system at equilibrium will shift to oppose a change?", a: "Le Chatelier's Principle", dist: ["Pauli Exclusion Principle", "Heisenberg Uncertainty", "Hund's Rule"], expl: "Le Chatelier's principle describes shifts in chemical equilibrium when stress (concentration, temperature, pressure) is applied."},
      {q: "What type of isomerism involves non-superimposable mirror images?", a: "Enantiomerism", dist: ["Diastereomerism", "Structural isomerism", "Cis-trans isomerism"], expl: "Chiral molecules that are non-superimposable mirror images of each other are called enantiomers."},
      {q: "What is the hybridization of the central carbon in a ketone?", a: "sp²", dist: ["sp", "sp³", "sp³d"], expl: "The carbonyl carbon is bonded to three groups with no lone pairs, giving it sp² hybridization and a trigonal planar geometry."},
      {q: "In NMR spectroscopy, what does chemical shift indicate?", a: "Electronic environment of nuclei", dist: ["Molecular mass", "Vibrational frequency", "Bond strength"], expl: "Chemical shift reveals the electron shielding around specific nuclei (like protons or carbon-13) in a molecule."},
      {q: "What is the term for a solution that resists changes in pH when small amounts of acid or base are added?", a: "Buffer solution", dist: ["Standard solution", "Saturated solution", "Ideal solution"], expl: "Buffers consist of weak acids/bases paired with their conjugate salts to absorb extra hydronium or hydroxide ions."},
      {q: "Which rule states that electrons will occupy degenerate orbitals singly before pairing up?", a: "Hund's Rule", dist: ["Aufbau Principle", "Pauli Principle", "Markovnikov's Rule"], expl: "Hund's rule maximizes total spin by keeping electrons unpaired in degenerate orbitals as long as possible."},
      {q: "What is the rate-determining step in an SN1 reaction?", a: "Carbocation formation", dist: ["Nucleophilic attack", "Leaving group protonation", "Deprotonation"], expl: "The slow first step is the dissociation of the leaving group to form a stable carbocation intermediate."},
      {q: "What is the molecular geometry of sulfur hexafluoride (SF6)?", a: "Octahedral", dist: ["Trigonal bipyramidal", "Tetrahedral", "Square planar"], expl: "SF6 has 6 bonding pairs and no lone pairs around sulfur, forming an octahedral geometry."},
      {q: "Which equation relates the electromotive force of an electrochemical cell to the concentrations of the reactants?", a: "Nernst equation", dist: ["Arrhenius equation", "Beer-Lambert law", "Henderson-Hasselbalch equation"], expl: "The Nernst equation calculates cell potential under non-standard conditions based on concentration and temperature."},
      {q: "What is the primary intermolecular force present in liquid water?", a: "Hydrogen bonding", dist: ["Dispersion forces", "Dipole-dipole forces", "Ionic bonding"], expl: "Hydrogen bonding forms between highly electronegative oxygen atoms and positive hydrogen atoms on adjacent water molecules."},
      {q: "In transition metal chemistry, what theory explains the splitting of d-orbital energies?", a: "Crystal Field Theory", dist: ["Valence Bond Theory", "VSEPR Theory", "Molecular Orbital Theory"], expl: "Crystal Field Theory details electrostatic interactions between metal d-orbitals and ligand lone pairs."},
      {q: "What thermodynamic quantity represents heat content at constant pressure?", a: "Enthalpy", dist: ["Entropy", "Gibbs Free Energy", "Internal Energy"], expl: "Enthalpy (H) measures heat flow under constant pressure conditions: ΔH = Qp."},
      {q: "Which indicator is commonly used in complexometric titrations of metal ions like Ca2+ and Mg2+?", a: "Eriochrome Black T", dist: ["Phenolphthalein", "Methyl orange", "Starch"], expl: "EBT binds to metal ions and changes color upon displacement by EDTA in complexometric titrations."}
    ],
    cs: [
      {q: "What is the average time complexity of QuickSort?", a: "O(n log n)", dist: ["O(n²)", "O(n)", "O(log n)"], expl: "QuickSort splits the list and averages O(n log n) comparisons, although its worst-case is O(n²)."},
      {q: "Which problem class includes problems whose solutions can be verified in polynomial time?", a: "NP", dist: ["P", "NP-Hard", "EXPTIME"], expl: "NP stands for Nondeterministic Polynomial time, representing problems whose solutions are verifiable in polynomial time."},
      {q: "What synchronization primitive allows multiple threads to access a finite pool of resources?", a: "Semaphore", dist: ["Mutex", "Monitor", "Spinlock"], expl: "Semaphores count available slots and regulate thread concurrency, unlike mutexes which allow only a single holder."},
      {q: "In database systems, what does the ACID property 'I' stand for?", a: "Isolation", dist: ["Integration", "Inheritance", "Idempotence"], expl: "Isolation ensures concurrent transactions run as if executed sequentially, preventing dirty reads and non-repeatable reads."},
      {q: "Which algorithm finds the shortest paths from a single source in a graph with non-negative edge weights?", a: "Dijkstra's Algorithm", dist: ["Bellman-Ford", "Floyd-Warshall", "Kruskal's"], expl: "Dijkstra's greedy strategy calculates shortest paths efficiently for non-negative edge weights."},
      {q: "What is the Halting Problem an example of?", a: "Undecidable problem", dist: ["P-Complete problem", "NP-Complete problem", "Tractable problem"], expl: "Alan Turing proved that no general algorithm can decide whether any arbitrary program halts on a given input."},
      {q: "Which data structure uses the LIFO (Last In, First Out) principle?", a: "Stack", dist: ["Queue", "Heap", "Hash Table"], expl: "Stacks push and pop elements from the same end, making them Last In, First Out (LIFO)."},
      {q: "What design pattern restricts the instantiation of a class to one single instance?", a: "Singleton pattern", dist: ["Factory pattern", "Observer pattern", "Strategy pattern"], expl: "Singleton pattern ensures a single global coordinate of state and prevents duplicate instantiation."},
      {q: "Which layer of the OSI model is responsible for routing packets across networks?", a: "Network layer", dist: ["Transport layer", "Data Link layer", "Session layer"], expl: "The Network layer handles logical addressing and packet routing (IP protocol)."},
      {q: "In compilers, what phase translates source code into a stream of tokens?", a: "Lexical analysis", dist: ["Syntax analysis", "Semantic analysis", "Code generation"], expl: "Lexical analysers (scanners) convert raw character streams into logical tokens (keywords, identifiers)."},
      {q: "What is a dead state or deadlock in operating systems?", a: "A state where threads are blocked waiting for resources held by each other", dist: ["A thread running in an infinite loop", "A thread terminated by the kernel", "A memory leak"], expl: "Deadlock occurs when circular wait requirements are met, freezing threads indefinitely."},
      {q: "Which CPU scheduling algorithm runs processes based on static time slices in a circular fashion?", a: "Round Robin", dist: ["Shortest Job First", "First-Come First-Served", "Priority Scheduling"], expl: "Round Robin allocates fixed quantum slices fairly in circular order."},
      {q: "What does the CAP Theorem state about distributed databases?", a: "You can only guarantee two out of Consistency, Availability, and Partition tolerance", dist: ["You must have Consistency and Speed", "Databases cannot scale horizontally", "Data must be backed up instantly"], expl: "CAP theorem states a network partition forces a trade-off between consistency and availability."},
      {q: "Which type of grammar describes regular expressions in the Chomsky hierarchy?", a: "Type 3 grammar", dist: ["Type 0", "Type 1", "Type 2"], expl: "Type 3 grammars define regular languages which are recognizable by finite automata."},
      {q: "What is the space complexity of BFS on a graph with depth d and branching factor b?", a: "O(b^d)", dist: ["O(d)", "O(b)", "O(b * d)"], expl: "BFS stores all boundary nodes, requiring space proportional to the bottom tier, which is O(b^d)."}
    ],
    history: [
      {q: "What treaty in 1919 ended World War I but created conditions that contributed to World War II?", a: "Treaty of Versailles", dist: ["Treaty of Westphalia", "Treaty of Utrecht", "Treaty of Ghent"], expl: "Versailles imposed heavy reparations and territory restrictions on Germany, fueling nationalist resentment."},
      {q: "Which code of law was established in ancient Mesopotamia around 1750 BCE?", a: "Code of Hammurabi", dist: ["Justinian Code", "Twelve Tables", "Napoleonic Code"], expl: "Hammurabi's code established 'an eye for an eye' laws and class-based legal scales in Babylon."},
      {q: "Who was the primary author of the United States Declaration of Independence?", a: "Thomas Jefferson", dist: ["Benjamin Franklin", "George Washington", "John Adams"], expl: "Jefferson drafted the Declaration under the Committee of Five in June 1776."},
      {q: "The Fall of Constantinople in 1453 marked the collapse of which empire?", a: "Byzantine Empire", dist: ["Holy Roman Empire", "Ottoman Empire", "Western Roman Empire"], expl: "Constantinople fell to Ottoman Sultan Mehmed II, ending the Byzantine (Eastern Roman) Empire."},
      {q: "What was the primary objective of the Marshall Plan after World War II?", a: "Rebuild European economies and prevent the spread of communism", dist: ["Establish the United Nations", "Disarm Germany", "Create the Warsaw Pact"], expl: "The US funded rebuilding to ensure economic stability and counter Soviet influence in Western Europe."},
      {q: "Which dynasty ruled China from 1368 to 1644, overseeing the construction of the majority of the Great Wall?", a: "Ming Dynasty", dist: ["Tang Dynasty", "Qing Dynasty", "Song Dynasty"], expl: "The Ming dynasty reinforced the wall to protect borders from northern Mongol and Manchu invaders."},
      {q: "What event in 1789 is considered the start of the French Revolution?", a: "Storming of the Bastille", dist: ["Reign of Terror", "Execution of Louis XVI", "Tennis Court Oath"], expl: "Revolutionaries seized the Bastille prison-fortress on July 14, 1789, a symbol of royal tyranny."},
      {q: "Who was the first Emperor of the Roman Empire, reigning from 27 BCE to 14 CE?", a: "Augustus Caesar", dist: ["Julius Caesar", "Nero", "Marcus Aurelius"], expl: "Born Octavian, Augustus established the Roman Principate after defeating Mark Antony."},
      {q: "What program under Franklin D. Roosevelt sought to pull the US out of the Great Depression?", a: "The New Deal", dist: ["The Great Society", "Square Deal", "Fair Deal"], expl: "The New Deal launched massive public works, financial reforms, and relief initiatives in the 1930s."},
      {q: "What agreement in 1648 established the modern system of state sovereignty in Europe?", a: "Peace of Westphalia", dist: ["Treaty of Utrecht", "Treaty of Tordesillas", "Congress of Vienna"], expl: "Westphalia ended the Thirty Years' War, cementing national sovereignty and religious self-determination."},
      {q: "Which conflict was fought between Carthage and Rome for hegemony in the Mediterranean?", a: "Punic Wars", dist: ["Peloponnesian War", "Persian Wars", "Gallic Wars"], expl: "Rome defeated Hannibal and Carthage across three Punic conflicts, destroying Carthage in 146 BCE."},
      {q: "What term describes the Soviet policy of restructuring political and economic systems in the 1980s?", a: "Perestroika", dist: ["Glasnost", "Appeasement", "Containment"], expl: "Mikhail Gorbachev introduced Perestroika (restructuring) alongside Glasnost (openness)."},
      {q: "Which English monarch signed the Magna Carta in 1215?", a: "King John", dist: ["King Henry VIII", "King Richard I", "King Edward I"], expl: "King John signed the document at Runnymede under pressure from rebel barons, limiting absolute royal power."},
      {q: "What event triggered the immediate entry of the United States into World War II?", a: "Bombing of Pearl Harbor", dist: ["Sinking of the Lusitania", "Invasion of Poland", "Battle of Britain"], expl: "Japan's surprise attack on December 7, 1941, prompted the US declaration of war the next day."},
      {q: "Which civilization built the ancient city of Machu Picchu in the Andes mountains?", a: "Inca Empire", dist: ["Aztec Empire", "Maya Civilization", "Olmec Civilization"], expl: "Machu Picchu was built as a royal estate for the Inca emperor Pachacuti in the 15th century."}
    ],
    literature: [
      {q: "Who wrote the dystopian novel '1984'?", a: "George Orwell", dist: ["Aldous Huxley", "Ray Bradbury", "Franz Kafka"], expl: "George Orwell (Eric Blair) published 1984 in 1949, creating concepts like Big Brother and Doublethink."},
      {q: "What literary term describes a character who contrasts with the protagonist to highlight particular qualities?", a: "Foil", dist: ["Antagonist", "Anti-hero", "Archetype"], expl: "A foil highlights traits of another character by contrast (e.g., Dr. Watson to Sherlock Holmes)."},
      {q: "In what Shakespearean play does the character Hamlet deliver the famous 'To be or not to be' soliloquy?", a: "Hamlet", dist: ["Macbeth", "Othello", "King Lear"], expl: "Hamlet speaks this soliloquy in Act 3, Scene 1, contemplating life, death, and action."},
      {q: "What narrative technique presents the thoughts and feelings of a character in a continuous, uninterrupted flow?", a: "Stream of consciousness", dist: ["Free indirect discourse", "Epistolary style", "Flashback"], expl: "Stream of consciousness mimics cognitive inner monologues (e.g., James Joyce, Virginia Woolf)."},
      {q: "Who wrote the epic poem 'The Odyssey' in ancient Greece?", a: "Homer", dist: ["Virgil", "Sophocles", "Euripides"], expl: "Homer is credited with writing the Iliad and the Odyssey around the 8th century BCE."},
      {q: "What novel begins with the famous line: 'It was the best of times, it was the worst of times'?", a: "A Tale of Two Cities", dist: ["Great Expectations", "David Copperfield", "Jane Eyre"], expl: "Charles Dickens began his French Revolution epic with this famous opening paradox."},
      {q: "What figure of speech involves an exaggeration for emphasis or comic effect?", a: "Hyperbole", dist: ["Metaphor", "Synecdoche", "Personification"], expl: "Hyperbole uses intentional overstatement for rhetorical force (e.g., 'I have a million things to do')."},
      {q: "Which 20th-century literary movement is characterized by a break from traditional forms and themes of alienation?", a: "Modernism", dist: ["Romanticism", "Realism", "Transcendentalism"], expl: "Modernism (1900-1945) features fragmented narratives and individual focus following WWI."},
      {q: "Who is the narrator of F. Scott Fitzgerald's novel 'The Great Gatsby'?", a: "Nick Carraway", dist: ["Jay Gatsby", "Tom Buchanan", "Daisy Buchanan"], expl: "Nick Carraway narrates the events surrounding Gatsby's tragic life and pursuit of Daisy."},
      {q: "What type of poem consists of 14 lines, typically written in iambic pentameter?", a: "Sonnet", dist: ["Ode", "Haiku", "Elegy"], expl: "Sonnets feature structured rhyming (Petrarchan or Shakespearean) and a thematic turn (volta)."},
      {q: "What term describes the purging of pity and fear that the audience experiences in classical tragedy?", a: "Catharsis", dist: ["Hamartia", "Hubris", "Anagnorisis"], expl: "Aristotle defined catharsis as the emotional release and purification experienced at the end of a tragedy."},
      {q: "Which Gothic novel is subtitled 'The Modern Prometheus'?", a: "Frankenstein", dist: ["Dracula", "The Castle of Otranto", "Wuthering Heights"], expl: "Mary Shelley's Frankenstein draws parallels to the titan Prometheus who created man and stole fire."},
      {q: "Who wrote the Victorian novel 'Jane Eyre' under the pen name Currer Bell?", a: "Charlotte Brontë", dist: ["Emily Brontë", "Anne Brontë", "George Eliot"], expl: "Charlotte Brontë published Jane Eyre in 1847 under the gender-neutral alias Currer Bell."},
      {q: "What is the term for a story that has a literal and a symbolic meaning?", a: "Allegory", dist: ["Satire", "Parable", "Fable"], expl: "Allegories use extended symbols to convey deeper political, moral, or spiritual truths (e.g., Animal Farm)."},
      {q: "In literature, what does 'Hamartia' refer to?", a: "A tragic flaw leading to a character's downfall", dist: ["The climax of a play", "Excessive pride", "A resolution of conflict"], expl: "Hamartia is the Greek term for error or tragic flaw (e.g., Hamlet's indecision or Macbeth's ambition)."}
    ],
    economics: [
      {q: "What economic law states that, all else equal, as the price of a good increases, quantity demanded decreases?", a: "Law of Demand", dist: ["Law of Supply", "Law of Diminishing Returns", "Say's Law"], expl: "The inverse relationship between price and quantity forms the fundamental law of demand."},
      {q: "What is the term for the next-best alternative foregone when a decision is made?", a: "Opportunity cost", dist: ["Sunk cost", "Fixed cost", "Marginal cost"], expl: "Opportunity cost measures the economic trade-off of choosing one alternative over another."},
      {q: "In game theory, what is a state where no player has an incentive to unilaterally change their strategy?", a: "Nash Equilibrium", dist: ["Pareto Efficiency", "Dominant Strategy", "Prisoner's Dilemma"], expl: "In a Nash equilibrium, each player's strategy is optimal given the strategies of all other players."},
      {q: "Which economic metric measures the total market value of all final goods and services produced within a country in a year?", a: "Gross Domestic Product (GDP)", dist: ["Gross National Product (GNP)", "Consumer Price Index (CPI)", "Net National Income"], expl: "GDP represents domestic production within geographical borders, regardless of nationality."},
      {q: "What is a market structure with only one seller of a unique product with no close substitutes?", a: "Monopoly", dist: ["Oligopoly", "Perfect Competition", "Monopolistic Competition"], expl: "A monopoly faces no competition and has high barrier entries, allowing it to set prices."},
      {q: "What is the primary tool used by Central Banks to control inflation and influence economic activity?", a: "Monetary policy (Interest Rates)", dist: ["Fiscal policy (Taxes)", "Tariffs", "Antitrust legislation"], expl: "Central banks adjust interest rates and open-market operations to manage money supply and stabilize growth."},
      {q: "What curve shows the relationship between unemployment and inflation?", a: "Phillips Curve", dist: ["Laffer Curve", "Lorenz Curve", "IS-LM Curve"], expl: "The Phillips curve models an inverse short-run relation between inflation and unemployment."},
      {q: "What concept describes a situation where resource allocation is optimal and no one can be made better off without making someone else worse off?", a: "Pareto efficiency", dist: ["Market equilibrium", "Comparative advantage", "Utility maximization"], expl: "Pareto optimality means zero waste, though it does not address wealth equality."},
      {q: "Who is widely regarded as the father of modern economics and wrote 'The Wealth of Nations'?", a: "Adam Smith", dist: ["John Maynard Keynes", "Karl Marx", "Milton Friedman"], expl: "Smith described the 'invisible hand' of free markets and division of labor in 1776."},
      {q: "What is the term for inflation accompanied by stagnant economic growth and high unemployment?", a: "Stagflation", dist: ["Hyperinflation", "Deflation", "Disinflation"], expl: "Stagflation challenges classical Keynesian policy, as inflation and stagnation occur together."},
      {q: "What is the term for a market failure where a third party is harmed by a transaction?", a: "Negative externality", dist: ["Public good", "Asymmetric information", "Free-rider problem"], expl: "Pollution is a [`classic negative externality`](file:///path/to/file) where societal cost exceeds private cost."},
      {q: "Which economic law states that as production increases, the cost per unit decreases?", a: "Economies of scale", dist: ["Law of diminishing returns", "Say's law", "Gresham's law"], expl: "Economies of scale represent cost advantages derived from scaling up operations."},
      {q: "What is the name of the theory stating that trade benefits countries that specialize in goods they make at lower relative opportunity costs?", a: "Comparative advantage", dist: ["Absolute advantage", "Mercantilism", "Protectionism"], expl: "David Ricardo developed comparative advantage to explain why free trade benefits all trading partners."},
      {q: "What curve displays the relationship between tax rates and tax revenues?", a: "Laffer Curve", dist: ["Lorenz Curve", "Phillips Curve", "Kuznets Curve"], expl: "The Laffer curve argues that tax rate increases beyond a threshold discourage work, reducing total revenue."},
      {q: "What index measures income inequality within a nation?", a: "Gini coefficient", dist: ["Human Development Index", "Consumer Price Index", "Big Mac Index"], expl: "Gini ranges from 0 (perfect equality) to 1 (perfect inequality, one person owns everything)."}
    ],
    psychology: [
      {q: "Which psychologist established the theory of classical conditioning using salivary responses in dogs?", a: "Ivan Pavlov", dist: ["B.F. Skinner", "Sigmund Freud", "Jean Piaget"], expl: "Pavlov paired food (unconditioned stimulus) with bells (conditioned stimulus) to elicit salivation."},
      {q: "What are the three structural elements of the mind in Freud's psychoanalytic theory?", a: "Id, Ego, Superego", dist: ["Conscious, Subconscious, Unconscious", "Anima, Animus, Shadow", "Persona, Ego, Self"], expl: "Id represents instinctual drives, Ego is realistic mediator, and Superego is moral conscience."},
      {q: "Which stage of Jean Piaget's cognitive development theory occurs from adolescence through adulthood?", a: "Formal operational stage", dist: ["Sensorimotor stage", "Preoperational stage", "Concrete operational stage"], expl: "Formal operations feature abstract reasoning, hypothesis testing, and systematic planning."},
      {q: "What psychological phenomenon describes the tendency for people to perform worse on tasks when others are watching?", a: "Social inhibition", dist: ["Social facilitation", "Bystander effect", "Cognitive dissonance"], expl: "Social inhibition affects complex/new tasks, whereas facilitation helps easy/known ones when watched."},
      {q: "Which brain structure is primarily associated with the consolidation of short-term memory to long-term memory?", a: "Hippocampus", dist: ["Amygdala", "Prefrontal cortex", "Cerebellum"], expl: "The hippocampus processes memory storage but does not store them permanently (memory consolidation)."},
      {q: "What is the term for the mental discomfort experienced by someone holding two contradictory beliefs?", a: "Cognitive dissonance", dist: ["Double bind", "Attribution error", "Confirmation bias"], expl: "Leon Festinger's cognitive dissonance theory shows people change beliefs to reduce discomfort."},
      {q: "Which hierarchy of human needs lists self-actualization at the top?", a: "Maslow's Hierarchy of Needs", dist: ["Erikson's Stages", "Kohlberg's Stages", "Rogers' Self Theory"], expl: "Abraham Maslow proposed needs must be met sequentially, culminating in self-actualization."},
      {q: "What famous and controversial study in 1971 investigated the psychological effects of becoming a prisoner or guard?", a: "Stanford Prison Experiment", dist: ["Milgram Obedience Study", "Asch Conformity Experiment", "Little Albert Study"], expl: "Philip Zimbardo ran the simulation which shut down early due to rapid, abusive behaviors of guards."},
      {q: "What type of conditioning involves reinforcing or punishing behaviors to increase or decrease their frequency?", a: "Operant conditioning", dist: ["Classical conditioning", "Observational learning", "Systematic desensitization"], expl: "B.F. Skinner developed operant conditioning using reinforcement (positive/negative) and punishments."},
      {q: "Which lobe of the cerebral cortex is primarily responsible for processing visual information?", a: "Occipital lobe", dist: ["Temporal lobe", "Parietal lobe", "Frontal lobe"], expl: "The occipital lobe contains the primary visual cortex (V1) in the back of the brain."},
      {q: "What term describes the tendency to search for, interpret, and recall info in a way that confirms prior beliefs?", a: "Confirmation bias", dist: ["Hindsight bias", "Fundamental attribution error", "Self-serving bias"], expl: "Confirmation bias causes selective processing and reinforcement of existing ideas."},
      {q: "Which psychological disorder is characterized by persistent, unwanted thoughts and repetitive behaviors?", a: "Obsessive-Compulsive Disorder", dist: ["Generalized Anxiety Disorder", "Schizophrenia", "Bipolar Disorder"], expl: "OCD features intrusive thoughts (obsessions) and compulsive actions to reduce anxiety."},
      {q: "What is the term for a child's understanding that objects continue to exist even when hidden?", a: "Object permanence", dist: ["Conservation", "Egocentrism", "Theory of mind"], expl: "Object permanence develops during Piaget's sensorimotor stage (typically by 8 months)."},
      {q: "Which neurotransmitter is most closely linked to reward pathways, pleasure, and motor control?", a: "Dopamine", dist: ["Serotonin", "Norepinephrine", "Acetylcholine"], expl: "Dopamine drives reward motivation, habit formation, and voluntary movement pathways."},
      {q: "What effect describes how performance improves simply because individuals know they are being observed?", a: "Hawthorne effect", dist: ["Placebo effect", "Flynn effect", "Stroop effect"], expl: "Hawthorne studies showed worker productivity spiked when changes were observed, regardless of physical factors."}
    ],
    philosophy: [
      {q: "Which ancient Greek philosopher was the teacher of Alexander the Great and wrote 'Nicomachean Ethics'?", a: "Aristotle", dist: ["Plato", "Socrates", "Epicurus"], expl: "Aristotle was a student of Plato, tutored Alexander, and wrote the Nicomachean Ethics on virtue."},
      {q: "What is the branch of philosophy concerned with the nature, origin, and limits of human knowledge?", a: "Epistemology", dist: ["Metaphysics", "Ethics", "Aesthetics"], expl: "Epistemology studies what we know, how we know it, and how we justify beliefs."},
      {q: "Who wrote the famous phrase 'Cogito, ergo sum' (I think, therefore I am)?", a: "René Descartes", dist: ["Immanuel Kant", "Friedrich Nietzsche", "Thomas Hobbes"], expl: "Descartes used methodic doubt in Meditations to locate this foundational absolute certainty."},
      {q: "Which ethical theory holds that the most moral action is the one that maximizes utility (happiness) for the most people?", a: "Utilitarianism", dist: ["Deontology", "Virtue ethics", "Nihilism"], expl: "Utilitarianism was developed by Jeremy Bentham and expanded by John Stuart Mill."},
      {q: "What is the name of Plato's famous allegory describing people chained in a cave seeing shadows on a wall?", a: "Allegory of the Cave", dist: ["Myth of Sisyphus", "Ship of Theseus", "Barber Paradox"], expl: "The Cave illustrates Plato's Theory of Forms: that physical objects are shadows of ideal forms."},
      {q: "What philosopher wrote 'Thus Spoke Zarathustra' and introduced the concept of the Ubermensch?", a: "Friedrich Nietzsche", dist: ["Arthur Schopenhauer", "Søren Kierkegaard", "Jean-Paul Sartre"], expl: "Nietzsche challenged traditional values, saying 'God is dead', and championed self-overcoming."},
      {q: "Which philosophical movement focuses on individual freedom, choice, and the search for meaning in an absurd universe?", a: "Existentialism", dist: ["Pragmatism", "Rationalism", "Empiricism"], expl: "Existentialism states that 'existence precedes essence' (Sartre, Camus, Kierkegaard)."},
      {q: "What formulation by Immanuel Kant serves as the supreme principle of morality in his deontology?", a: "Categorical Imperative", dist: ["Golden Rule", "Social Contract", "Utilitarian calculus"], expl: "The Categorical Imperative demands acting only on maxims that you could universalize without contradiction."},
      {q: "What is the name of the paradox regarding a ship that has had all its wooden parts replaced over time?", a: "Ship of Theseus", dist: ["Achilles and the Tortoise", "Russell's Paradox", "Zeno's Paradox"], expl: "The Ship of Theseus examines whether an object retains its identity when all components are replaced."},
      {q: "Which philosopher argued that in a state of nature, human life is 'solitary, poor, nasty, brutish, and short'?", a: "Thomas Hobbes", dist: ["John Locke", "Jean-Jacques Rousseau", "Karl Marx"], expl: "Hobbes' Leviathan argues for a strong sovereign contract to prevent natural anarchy."},
      {q: "What is the branch of metaphysics that studies the nature of being, existence, or reality?", a: "Ontology", dist: ["Cosmology", "Teleology", "Theology"], expl: "Ontology deals with the nature of being, classification of entities, and categories of existence."},
      {q: "Which philosopher is known for 'Occam's Razor', advocating for simpler explanations over complex ones?", a: "William of Ockham", dist: ["Francis Bacon", "Thomas Aquinas", "Roger Bacon"], expl: "Occam's razor advises that entities should not be multiplied beyond necessity (choose simpler hypotheses)."},
      {q: "What logical fallacy attacks the person making an argument rather than the argument itself?", a: "Ad hominem", dist: ["Straw man", "Red herring", "Slippery slope"], expl: "Ad hominem (to the man) attacks character instead of addressing the validity of logic."},
      {q: "Who is the philosopher associated with the social contract who wrote 'Man is born free, and everywhere he is in chains'?", a: "Jean-Jacques Rousseau", dist: ["John Locke", "Thomas Hobbes", "Baruch Spinoza"], expl: "Rousseau examined democracy and the 'general will' of citizens in The Social Contract."},
      {q: "Which theory of truth states that a statement is true if it aligns with external facts or reality?", a: "Correspondence theory", dist: ["Coherence theory", "Pragmatic theory", "Deflationary theory"], expl: "Correspondence theory defines truth as matching reality, e.g., 'Snow is white' is true iff snow is white."}
    ],
    business: [
      {q: "What framework analyzes competitive intensity and attractiveness of an industry?", a: "Porter's Five Forces", dist: ["SWOT Analysis", "BCG Matrix", "Value Chain Analysis"], expl: "Michael Porter's model measures entry threat, rivalry, substitute threat, and buyer/supplier bargaining power."},
      {q: "What does the term 'Weighted Average Cost of Capital' (WACC) represent?", a: "The average rate a business pays to finance its assets", dist: ["The total interest rate on bank loans", "The return on equity", "The discount rate of government bonds"], expl: "WACC blends cost of equity and debt based on target leverage structure to set hurdle rates."},
      {q: "In accounting, what is the fundamental accounting equation?", a: "Assets = Liabilities + Equity", dist: ["Revenue - Expenses = Assets", "Cash = Equity + Liabilities", "Assets = Equity - Liabilities"], expl: "Every balance sheet reconciles total assets to sources of capital (liabilities and shareholders' equity)."},
      {q: "Which matrix categorizes business units based on market growth rate and relative market share?", a: "BCG Matrix", dist: ["Ansoff Matrix", "GE McKinsey Matrix", "Porter's Generic Strategies"], expl: "The Boston Consulting Group matrix classifies divisions as Stars, Cash Cows, Question Marks, or Dogs."},
      {q: "What is the corporate governance agency problem?", a: "A conflict of interest between managers and shareholders", dist: ["The dispute between employees and HR", "The conflict between marketing and sales", "The regulatory compliance fees"], expl: "Agency theory describes conflict when agents (managers) act in self-interest over principals (owners)."},
      {q: "What does EBITDA stand for?", a: "Earnings Before Interest, Taxes, Depreciation, and Amortization", dist: ["Earnings Before Income, Tariffs, Debt, and Auditing", "Equity Before Investment, Trading, Debt, and Asset-growth", "Economies Before Inflation, Tariffs, Deficits, and Assets"], expl: "EBITDA measures operational profitability, stripping financing and non-cash depreciation effects."},
      {q: "In operations, what is the term for the sequence of stages in a product's creation and distribution?", a: "Supply Chain", dist: ["Value Proposition", "Gantt Chart", "Kanban Board"], expl: "Supply chains manage flow from raw materials to final delivery to end users."},
      {q: "What concept describes a company's ability to maintain a competitive advantage over rivals?", a: "Sustainable competitive advantage", dist: ["Market penetration", "Joint venture", "Leveraged buyout"], expl: "A sustainable advantage is difficult for competitors to replicate, often evaluated by VRIN traits."},
      {q: "What type of cost does not change with the volume of goods or services produced?", a: "Fixed cost", dist: ["Variable cost", "Marginal cost", "Opportunity cost"], expl: "Fixed costs (e.g., rent, insurance, salaries) remain constant regardless of production level."},
      {q: "What is the primary purpose of a Balance Sheet?", a: "Showing a company's financial position at a specific point in time", dist: ["Tracking revenue and expenses over a quarter", "Detailing cash inflows and outflows", "Outlining sales targets"], expl: "Balance sheets provide a snapshot of assets, liabilities, and equity at a given date."},
      {q: "What is the financial metric that measures how long capital is tied up in inventory and receivables before turning into cash?", a: "Cash Conversion Cycle", dist: ["Working Capital Ratio", "Debt-to-Equity Ratio", "Return on Assets"], expl: "CCC measures time elapsed from purchasing inputs to collecting cash from sales."},
      {q: "Which strategy involves expanding a company's business operations into different stages of production?", a: "Vertical integration", dist: ["Horizontal integration", "Diversification", "Franchising"], expl: "Vertical integration means controlling supply steps upstream (backward) or distribution downstream (forward)."},
      {q: "What project management framework uses cards to visualize tasks on a board to optimize workflow?", a: "Kanban", dist: ["Scrum", "Waterfall", "Critical Path Method"], expl: "Kanban visually tracks progress to prevent bottlenecks and manage WIP (Work In Progress)."},
      {q: "What is the term for a corporate strategy where one company buys another to gain control?", a: "Acquisition", dist: ["Merger", "Joint venture", "Strategic alliance"], expl: "An acquisition involves one firm absorbing another, purchasing assets or majority stock."},
      {q: "What is the definition of Return on Investment (ROI)?", a: "(Net Profit / Cost of Investment) * 100", dist: ["(Revenue / Profit) * 100", "(Equity / Debt) * 100", "(Assets / Liabilities) * 100"], expl: "(Net Profit / Cost of Investment) * 100 calculates return relative to cost: (Gain - Cost) / Cost."}
    ],
    marketing: [
      {q: "In marketing strategy, what do the '4 Ps' stand for?", a: "Product, Price, Place, Promotion", dist: ["People, Process, Physical evidence, Performance", "Positioning, Public-relations, Profit, Purchasing", "Plan, Price, Platform, Promotion"], expl: "The 4 Ps represent Jerome McCarthy's classic marketing mix for tactical positioning."},
      {q: "What metric measures the cost associated with acquiring a single customer?", a: "Customer Acquisition Cost (CAC)", dist: ["Customer Lifetime Value (LTV)", "Return on Ad Spend (ROAS)", "Click-Through Rate (CTR)"], expl: "CAC is calculated by dividing total sales/marketing spend by new customers acquired."},
      {q: "What is the term for dividing a market into distinct groups of buyers with different needs or characteristics?", a: "Market segmentation", dist: ["Market penetration", "Brand positioning", "Product differentiation"], expl: "Segmentation can be demographic, psychographic, behavioral, or geographic to target campaigns."},
      {q: "What concept represents the monetary value a customer brings to a brand over their entire relationship?", a: "Customer Lifetime Value (LTV)", dist: ["Net Promoter Score (NPS)", "Conversion Rate", "Return on Investment"], expl: "LTV models long-term customer worth, helping justify acquisition costs (target LTV:CAC is 3:1)."},
      {q: "What is search engine optimization (SEO) primarily focused on?", a: "Increasing organic traffic from search engines", dist: ["Running paid banner ads", "Creating social media profiles", "Formatting corporate databases"], expl: "SEO improves unpaid (organic) search engine ranking visibility on Google/Bing."},
      {q: "What type of marketing involves creating and sharing valuable free content to attract and retain customers?", a: "Content marketing", dist: ["Affiliate marketing", "Guerilla marketing", "Direct response marketing"], expl: "Content marketing builds trust and authority via blogs, videos, and guides."},
      {q: "What is the click-through rate (CTR) formula?", a: "(Clicks / Impressions) * 100", dist: ["(Conversions / Clicks) * 100", "(Impressions / Clicks) * 100", "(Revenue / Cost) * 100"], expl: "CTR measures clicks received relative to total impressions of an ad/link."},
      {q: "What marketing framework models the consumer journey from initial awareness to final purchase?", a: "AIDA model", dist: ["PESTEL analysis", "Porter's model", "SWOT framework"], expl: "AIDA stands for Attention, Interest, Desire, Action, modeling purchase funnels."},
      {q: "What metric measures customer loyalty and likelihood to recommend a product to others?", a: "Net Promoter Score (NPS)", dist: ["Churn rate", "Retention rate", "CTR"], expl: "NPS scores customers on a scale of -100 to 100 based on likelihood to recommend (Promoters - Detractors)."},
      {q: "What does 'positioning' refer to in marketing?", a: "The place a brand occupies in the minds of consumers relative to competitors", dist: ["The retail shelf location", "The geographic headquarters of a firm", "The hierarchical structure of the marketing team"], expl: "Positioning builds a brand's unique identity, image, and value proposition in minds."},
      {q: "What is the term for marketing that spreads organically via word-of-mouth or social sharing?", a: "Viral marketing", dist: ["Influencer marketing", "Direct marketing", "B2B marketing"], expl: "Viral marketing leverages users to share campaigns rapidly, achieving exponential reach."},
      {q: "Which pricing strategy sets a high initial price to target early adopters before gradually lowering it?", a: "Price skimming", dist: ["Penetration pricing", "Cost-plus pricing", "Dynamic pricing"], expl: "Skimming captures high margins early in a product lifecycle when competition is low."},
      {q: "What is the term for a group of consumers selected to evaluate a product or campaign in a guided discussion?", a: "Focus group", dist: ["A/B cohort", "Target segment", "Beta test group"], expl: "Focus groups capture qualitative consumer feedback through guided discussion."},
      {q: "What does 'Omnichannel' marketing refer to?", a: "Providing a seamless customer experience across all physical and digital channels", dist: ["Running ads on every television network", "Selling products in multiple international markets", "Using multiple agency vendors"], expl: "Omnichannel integrates messaging and purchase paths across mobile, web, and physical stores."},
      {q: "Which metric describes the percentage of website visitors who complete a desired transaction?", a: "Conversion rate", dist: ["Bounce rate", "Click-through rate", "Exit rate"], expl: "Conversion rate measures actions taken divided by total visitors, indicating UI/marketing effectiveness."}
    ],
    engineering: [
      {q: "What thermodynamic cycle represents the ideal limit of a heat engine's efficiency?", a: "Carnot cycle", dist: ["Rankine cycle", "Otto cycle", "Diesel cycle"], expl: "The Carnot cycle uses reversible isothermal and adiabatic processes to define peak thermodynamic efficiency limits."},
      {q: "Which law states that the current passing through a conductor between two points is proportional to the voltage?", a: "Ohm's Law", dist: ["Kirchhoff's Law", "Faraday's Law", "Lenz's Law"], expl: "Ohm's law defines V = IR for ideal conductors, linking current to voltage and resistance."},
      {q: "In materials science, what is the term for a material's resistance to localized plastic deformation?", a: "Hardness", dist: ["Ductility", "Toughness", "Elasticity"], expl: "Hardness is tested via indentation (Mohs, Brinell, Rockwell scales) to measure scratch/wear resistance."},
      {q: "What type of signal processing transform converts a signal from the time domain to the frequency domain?", a: "Fourier Transform", dist: ["Laplace Transform", "Z-Transform", "Wavelet Transform"], expl: "Fourier transforms break down signals into constituent frequencies, enabling frequency analysis."},
      {q: "What is the primary parameter defined as the ratio of stress to strain in the elastic region of a material?", a: "Young's Modulus", dist: ["Poisson's Ratio", "Shear Modulus", "Bulk Modulus"], expl: "Young's Modulus measures tensile stiffness: stress / strain within the linear limit."},
      {q: "Which theorem states that a continuous-time signal can be fully reconstructed if sampled at a rate greater than twice its maximum frequency?", a: "Nyquist-Shannon Sampling Theorem", dist: ["Central Limit Theorem", "Bayes' Theorem", "Shannon Entropy Theorem"], expl: "The Nyquist rate (2f) prevents signal aliasing during digital sampling."},
      {q: "What is the name of the control system component that uses proportional, integral, and derivative terms?", a: "PID Controller", dist: ["Operational Amplifier", "Microcontroller", "Logic Gate"], expl: "PID controllers utilize feedback loops to correct error differences dynamically."},
      {q: "In fluid mechanics, what dimensionless number represents the ratio of inertial forces to viscous forces?", a: "Reynolds Number", dist: ["Nusselt Number", "Prandtl Number", "Mach Number"], expl: "Reynolds number determines laminar vs turbulent flow regimes in pipes and channels."},
      {q: "Which structural engineering element is designed primarily to resist forces acting lateral to its axis?", a: "Beam", dist: ["Column", "Truss", "Cable"], expl: "Beams carry transverse loads, causing internal shear and bending moments."},
      {q: "What is the term for the loss of energy as sound, heat, or vibration in a mechanical system?", a: "Dissipation", dist: ["Resonance", "Friction", "Inertia"], expl: "Dissipation represents energy conversions that leave the system's active work path (such as friction to heat)."},
      {q: "Which logic gate outputs high only when both of its inputs are different?", a: "XOR gate", dist: ["AND gate", "OR gate", "NAND gate"], expl: "XOR (Exclusive OR) outputs true if inputs are distinct (1,0 or 0,1)."},
      {q: "What type of stress acts parallel to the plane of a cross-section of a material?", a: "Shear stress", dist: ["Tensile stress", "Compressive stress", "Normal stress"], expl: "Shear stress acts coplanar to the material cross-section, causing sliding deformation."},
      {q: "What thermodynamic cycle is typically used to model steam power plants?", a: "Rankine cycle", dist: ["Carnot cycle", "Brayton cycle", "Otto cycle"], expl: "Rankine cycles model water-steam systems in power stations to generate electricity."},
      {q: "In circuit design, what is the term for a circuit that allows current to flow in only one direction?", a: "Rectifier", dist: ["Amplifier", "Oscillator", "Modulator"], expl: "Rectifiers use diodes to convert AC current (bi-directional) to DC (unidirectional)."},
      {q: "What type of drawing is used in engineering to show the individual components of an assembly separated slightly?", a: "Exploded view drawing", dist: ["Isometric drawing", "Orthographic projection", "Sectional view drawing"], expl: "Exploded views clarify assembly steps and spatial relations of parts."}
    ],
    medicine: [
      {q: "What is the name of the largest artery in the human body, which carries oxygenated blood away from the heart?", a: "Aorta", dist: ["Vena Cava", "Pulmonary Artery", "Femoral Artery"], expl: "The aorta originates from the left ventricle and branches to supply the body."},
      {q: "Which class of drugs is primarily used to treat bacterial infections and is ineffective against viruses?", a: "Antibiotics", dist: ["Antivirals", "Antifungals", "Antihistamines"], expl: "Antibiotics target bacterial processes and structures, not viral replication mechanisms."},
      {q: "What type of blood cell is primarily responsible for carrying oxygen throughout the body?", a: "Red blood cell (Erythrocyte)", dist: ["White blood cell", "Platelet", "Plasma"], expl: "Erythrocytes lack nuclei and pack hemoglobin to transport oxygen via blood flow."},
      {q: "What is the name of the autoimmune disease characterized by chronic inflammation of the joints?", a: "Rheumatoid arthritis", dist: ["Osteoarthritis", "Gout", "Lupus"], expl: "Rheumatoid arthritis involves immune attacks on synovial tissues, unlike degenerative osteoarthritis."},
      {q: "Which organ is primarily responsible for detoxifying chemicals, metabolizing drugs, and secreting bile?", a: "Liver", dist: ["Kidney", "Pancreas", "Gallbladder"], expl: "The liver carries out drug metabolism, protein synthesis, and secretes bile."},
      {q: "What is the term for the state of equilibrium or physiological stability within the body?", a: "Homeostasis", dist: ["Metabolism", "Osmosis", "Anabolism"], expl: "Homeostasis regulates temperature, pH, fluid levels, and chemical concentrations in ranges."},
      {q: "Which cranial nerve is responsible for the sense of smell?", a: "Olfactory nerve (CN I)", dist: ["Optic nerve", "Vagus nerve", "Facial nerve"], expl: "Cranial Nerve I detects odorants in the nasal cavity and sends signals to the olfactory bulb."},
      {q: "What hormone is produced by the pancreas to lower blood glucose levels?", a: "Insulin", dist: ["Glucagon", "Cortisol", "Epinephrine"], expl: "Insulin prompts cells to take up glucose from blood, lowering systemic glucose levels."},
      {q: "In pharmacology, what term describes what the body does to a drug (absorption, distribution, metabolism, excretion)?", a: "Pharmacokinetics", dist: ["Pharmacodynamics", "Toxicology", "Bioavailability"], expl: "Pharmacokinetics models concentration changes over time (ADME)."},
      {q: "What is the medical term for high blood pressure?", a: "Hypertension", dist: ["Hypotension", "Hyperglycemia", "Tachycardia"], expl: "Hypertension raises risk for stroke, heart attack, and kidney failure."},
      {q: "Which organ system is responsible for producing hormones that regulate growth and metabolism?", a: "Endocrine system", dist: ["Nervous system", "Lymphatic system", "Digestive system"], expl: "The endocrine system consists of glands (thyroid, pituitary, adrenal) secreting hormones."},
      {q: "What is the primary function of platelets (thrombocytes)?", a: "Blood clotting", dist: ["Oxygen transport", "Immune defense", "Antibody synthesis"], expl: "Platelets aggregate at vascular injury sites to form a plug (hemostasis)."},
      {q: "Which division of the autonomic nervous system is responsible for the 'fight or flight' response?", a: "Sympathetic nervous system", dist: ["Parasympathetic nervous system", "Somatic nervous system", "Central nervous system"], expl: "Sympathetic activation increases heart rate, dilates airways, and diverts blood to muscles."},
      {q: "What is the primary site of nutrient absorption in the human digestive tract?", a: "Small intestine", dist: ["Stomach", "Large intestine", "Esophagus"], expl: "Villi and microvilli in the small intestine maximize surface area for nutrient absorption."},
      {q: "Which structure connects muscle to bone?", a: "Tendon", dist: ["Ligament", "Cartilage", "Joint"], expl: "Tendons transmit muscle forces to move bones, while ligaments connect bone to bone."}
    ],
    law: [
      {q: "What legal doctrine states that court decisions should be guided by precedent?", a: "Stare decisis", dist: ["Habeas corpus", "Mens rea", "Res ipsa loquitur"], expl: "Stare decisis ('to stand by things decided') binds lower courts to higher court rulings in similar cases."},
      {q: "Which amendment to the US Constitution protects freedom of speech, religion, and the press?", a: "First Amendment", dist: ["Second Amendment", "Fourth Amendment", "Fifth Amendment"], expl: "First Amendment bars Congress from restricting core expressive and religious liberties."},
      {q: "In criminal law, what term refers to the mental intent to commit a crime?", a: "Mens rea", dist: ["Actus reus", "Habeas corpus", "Prima facie"], expl: "Mens rea (guilty mind) must match actus reus (guilty act) to establish criminal liability."},
      {q: "What branch of civil law deals with civil wrongs that cause harm or loss, resulting in legal liability?", a: "Tort law", dist: ["Contract law", "Property law", "Constitutional law"], expl: "Torts resolve civil disputes like negligence, battery, and defamation through compensation."},
      {q: "What standard of proof is required to convict a defendant in a criminal trial?", a: "Beyond a reasonable doubt", dist: ["Preponderance of the evidence", "Clear and convincing evidence", "Reasonable suspicion"], expl: "Criminal trials require the highest standard of proof due to the severity of criminal penalties."},
      {q: "Which Supreme Court case in 1803 established the principle of judicial review in the United States?", a: "Marbury v. Madison", dist: ["McCulloch v. Maryland", "Brown v. Board of Education", "Roe v. Wade"], expl: "Chief Justice Marshall affirmed the court's power to nullify unconstitutional federal laws."},
      {q: "What is the term for a formal written agreement between two or more sovereign states?", a: "Treaty", dist: ["Contract", "Statute", "Executive order"], expl: "Treaties govern international relations under international law frameworks."},
      {q: "Which type of contract is formed by an exchange of promises where both parties are bound?", a: "Bilateral contract", dist: ["Unilateral contract", "Implied contract", "Void contract"], expl: "Bilateral contracts bind both parties instantly upon mutual promise exchange."},
      {q: "What constitutional writ allows a prisoner to challenge the lawfulness of their imprisonment?", a: "Habeas corpus", dist: ["Writ of mandamus", "Writ of certiorari", "Subpoena"], expl: "Habeas corpus is the legal check against arbitrary detention, demanding judicial justification."},
      {q: "What is the term for an oral statement made under oath in a court or during a deposition?", a: "Testimony", dist: ["Objection", "Hearsay", "Affidavit"], expl: "Testimony represents sworn verbal evidence given by a witness."},
      {q: "What is the term for the process of selecting a jury through questioning by attorneys?", a: "Voir dire", dist: ["Arraignment", "Deposition", "Discovery"], expl: "Voir dire ('to speak the truth') determines if jurors are biased or unfit for a trial."},
      {q: "Which type of tort does not require proof of intent or negligence, holding a party responsible for absolute safety?", a: "Strict liability", dist: ["Intentional tort", "Negligence", "Product liability"], expl: "Strict liability applies to inherently dangerous activities (e.g. wild animals or blasting)."},
      {q: "What constitutional clause prevents the government from treating citizens of different states unequally?", a: "Privileges and Immunities Clause", dist: ["Equal Protection Clause", "Due Process Clause", "Establishment Clause"], expl: "Article IV's clause guarantees that states do not discriminate against out-of-state residents."},
      {q: "In contract law, what is the term for something of value exchanged between parties, necessary for a contract to be binding?", a: "Consideration", dist: ["Offer", "Acceptance", "Mutual assent"], expl: "Consideration is the required value exchange (detriment or benefit) in contracts."},
      {q: "What is the term for an out-of-court statement offered to prove the truth of the matter asserted, generally inadmissible?", a: "Hearsay", dist: ["Testimony", "Affidavit", "Deposition"], expl: "Hearsay is generally excluded because the original speaker cannot be under cross-examination."}
    ]
  };

  const makeBankGenerator = (subj) => {
    return (s, diff, i, num) => {
      const bank = QUIZ_BANKS[subj] || QUIZ_BANKS.physics;
      const shuffledBank = shuffleSeeded(bank, (num || 1) * 7);
      const item = shuffledBank[i % shuffledBank.length];
      const opts = shuffleSeeded([item.a, ...item.dist], (num || 1) * 31 + i);
      return { q: `Question ${i+1}: ${item.q}`, opts, ans: opts.indexOf(item.a), expl: item.expl };
    };
  };

  // Procedural generators that use index (i) to make every question unique
  const generators = {
    math: (subj, diff, i, num) => {
      const seed = (num || 1) * 100 + i;
      const isHard = diff === 'hard';
      const mult = isHard ? (i + 5) : 2;
      
      const randRange = (min, max, offset) => {
        const r = seededRandom(seed + offset);
        return Math.floor(r * (max - min)) + min;
      };
      
      const a = randRange(2, 8 * mult + 2, 1);
      const b = randRange(2, 5 * mult + 2, 2);
      const c = randRange(1, 10 * mult + 1, 3);
      const d = randRange(1, 10 * mult + 1, 4);

      const types = ['derivative', 'integral', 'matrix', 'limit'];
      const typeIdx = Math.floor(seededRandom(seed + 5) * types.length);
      const type = types[typeIdx];
      
      let q, ans;
      const options = [];
      if (type === 'derivative') {
        q = `Compute the derivative: d/dx (${a}x^${b} + ${c}x)`;
        ans = `${a*b}x^${b-1} + ${c}`;
        options.push(ans, `${a*b}x^${b} + ${c}`, `${a}x^${b-1} + ${c}`, `${a*b}x^${b-1}`);
      } else if (type === 'integral') {
        q = `Evaluate the indefinite integral: ∫ ${a*b}x^${b-1} dx`;
        ans = `${a}x^${b} + C`;
        options.push(ans, `${a}x^${b+1} + C`, `${a*b}x^${b} + C`, `${a}x^${b-1} + C`);
      } else if (type === 'matrix') {
        q = `Find the determinant of the 2x2 matrix: [[${a}, ${b}], [${c}, ${d}]]`;
        ans = (a*d - b*c).toString();
        options.push(ans, (a*d + b*c).toString(), (a*c - b*d).toString(), (a+d - (b+c)).toString());
      } else {
        q = `Evaluate the limit as x → ∞ of (${a}x^2 + ${b}x) / (${c}x^2 - ${d})`;
        const exact = a/c;
        ans = Number.isInteger(exact) ? exact.toString() : exact.toFixed(2);
        options.push(ans, '0', 'Infinity', Number.isInteger(exact) ? (exact+1).toString() : (exact+1).toFixed(2));
      }

      const uniqueOpts = [...new Set(options)];
      while(uniqueOpts.length < 4) uniqueOpts.push('None of the above');
      
      const shuffledOpts = shuffleSeeded(uniqueOpts, seed + 10);
      
      return { q: `Question ${i+1}: ${q}`, opts: shuffledOpts, ans: shuffledOpts.indexOf(ans), expl: `This tests college-level ${type} principles.` };
    },
    physics: makeBankGenerator('physics'),
    biology: makeBankGenerator('biology'),
    chemistry: makeBankGenerator('chemistry'),
    cs: makeBankGenerator('cs'),
    history: makeBankGenerator('history'),
    literature: makeBankGenerator('literature'),
    economics: makeBankGenerator('economics'),
    psychology: makeBankGenerator('psychology'),
    philosophy: makeBankGenerator('philosophy'),
    business: makeBankGenerator('business'),
    marketing: makeBankGenerator('marketing'),
    engineering: makeBankGenerator('engineering'),
    medicine: makeBankGenerator('medicine'),
    law: makeBankGenerator('law'),
    default: (subj, diff, i, num) => {
      const verbs = ['Analyzing', 'Optimizing', 'Integrating', 'Evaluating', 'Synthesizing', 'Implementing'];
      const nouns = ['frameworks', 'paradigms', 'dynamics', 'systems', 'methodologies', 'structures', 'metrics', 'variables', 'principles'];
      const adjs = ['fundamental', 'critical', 'primary', 'secondary', 'theoretical', 'empirical', 'structural'];

      let subjSeed = 0;
      for (let charIdx = 0; charIdx < subj.length; charIdx++) {
        subjSeed += subj.charCodeAt(charIdx);
      }
      
      const seed = subjSeed + (num || 1) * 17 + i * 37;
      const randChoice = (arr, offset) => arr[Math.floor(seededRandom(seed + offset) * arr.length)];
      
      const v = randChoice(verbs, 1);
      const n1 = randChoice(nouns, 2);
      const n2 = randChoice(nouns, 3);
      const adj = randChoice(adjs, 4);
      
      const templates = [
        `What is the primary role of ${adj} ${n1} in ${subj}?`,
        `When ${v.toLowerCase()} ${n1}, which factor is most critical?`,
        `Which of the following best defines the relationship between ${n1} and ${n2} in ${subj}?`,
        `In advanced ${subj}, ${v.toLowerCase()} is often dependent on what?`,
        `What is a common challenge when implementing ${adj} ${n2} in ${subj}?`
      ];
      
      const q = templates[Math.floor(seededRandom(seed + 5) * templates.length)];
      
      const n3 = nouns[Math.floor(seededRandom(seed + 6) * nouns.length)];
      const n4 = nouns[Math.floor(seededRandom(seed + 7) * nouns.length)];
      const adj1 = adjs[Math.floor(seededRandom(seed + 8) * adjs.length)];
      const adj2 = adjs[Math.floor(seededRandom(seed + 9) * adjs.length)];
      
      const options = [
        `The enhancement of core ${n3}`,
        `Utilizing ${adj1} ${n4}`,
        `A reduction in ${n1} dependency`,
        `Focusing entirely on ${adj2} aspects`
      ];

      const correctIdx = Math.floor(seededRandom(seed + 10) * 4);
      const ansText = options[correctIdx];
      
      const shuffledOpts = shuffleSeeded(options, seed + 11);
      
      return { 
        q: `Question ${i+1}: ${q}`, 
        opts: shuffledOpts, 
        ans: shuffledOpts.indexOf(ansText), 
        expl: `In the study of ${subj}, ${ansText.toLowerCase()} is generally considered a core methodological approach.` 
      };
    }
  };

  function init(){
    updateStats();
    renderGrid(activeFilter);

    // Search
    $('#quiz-go-btn').addEventListener('click', doSearch);
    $('#quiz-subject-input').addEventListener('keydown',e=>{if(e.key==='Enter')doSearch()});

    // Tags
    $$('.quiz-tag').forEach(t=>t.addEventListener('click',()=>{
      $$('.quiz-tag').forEach(x=>x.classList.remove('active'));t.classList.add('active');
      activeFilter=t.dataset.q;
      $('#quiz-subject-input').value='';
      renderGrid(activeFilter);
    }));
  }

  function doSearch(){
    const q = $('#quiz-subject-input').value.trim().toLowerCase();
    if(!q) return;
    $$('.quiz-tag').forEach(x=>x.classList.remove('active'));
    activeFilter = q;
    renderGrid(q);
  }

  function updateStats(){
    const completed = Object.values(progress).length;
    $('#stat-quizzes-done').textContent = completed;
    
    // Check streak
    const td = todayStr();
    if(streak.date !== td) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;
      if(streak.date !== yStr && streak.date !== '') {
        streak.count = 0; // missed a day
      }
    }
    $('#stat-streak').textContent = streak.count;
  }

  function renderGrid(subject){
    const wrap = $('#quiz-grid-wrap');
    wrap.innerHTML = `<h3 style="margin-bottom: 8px; text-transform: capitalize;">${esc(subject)} Quizzes</h3><p style="font-size: .85rem; color: var(--text-tertiary);">40 quizzes available. Complete previous ones to unlock the next.</p>`;
    
    const grid = document.createElement('div');
    grid.className = 'quiz-grid';

    for(let i=1; i<=NUM_QUIZZES; i++){
      const diff = i <= 20 ? 'easy' : 'hard';
      const qCount = diff === 'easy' ? 10 : 15;
      const key = `${subject}_${i}`;
      const prevKey = `${subject}_${i-1}`;
      
      const isDone = !!progress[key];
      const isUnlocked = i === 1 || !!progress[prevKey] || isDone;

      const cell = document.createElement('div');
      cell.className = `quiz-cell ${isDone ? 'done' : ''} ${!isUnlocked ? 'locked' : ''}`;
      
      let scoreHtml = '';
      if(isDone) {
        scoreHtml = `<span class="quiz-score-sm">${progress[key].score}/${progress[key].total}</span>`;
      }

      cell.innerHTML = `
        <span class="quiz-num">Q${i}</span>
        <span class="quiz-diff ${diff}">${diff}</span>
        ${scoreHtml}
      `;

      if(isUnlocked) {
        cell.addEventListener('click', () => startQuiz(subject, i, diff, qCount));
      }

      grid.appendChild(cell);
    }
    wrap.appendChild(grid);
  }

  // Active Quiz State
  let currentQuestions = [];
  let currentIdx = 0;
  let currentScore = 0;
  let currentQuizKey = '';

  function startQuiz(subject, num, diff, count){
    $('#quiz-select').classList.add('hidden');
    const active = $('#quiz-active');
    active.classList.remove('hidden');
    
    currentQuizKey = `${subject}_${num}`;
    currentScore = 0;
    currentIdx = 0;
    
    // Generate questions
    currentQuestions = [];
    const genFn = generators[subject] || generators.default;
    for(let i=0; i<count; i++){
      currentQuestions.push(genFn(subject, diff, i, num));
    }

    renderQuestion();
  }

  function renderQuestion(){
    const active = $('#quiz-active');
    if(currentIdx >= currentQuestions.length){
      endQuiz();
      return;
    }

    const q = currentQuestions[currentIdx];
    const pct = (currentIdx / currentQuestions.length) * 100;

    active.innerHTML = `
      <div class="quiz-prog-row">
        <span>Question ${currentIdx + 1} of ${currentQuestions.length}</span>
        <span>Score: ${currentScore}</span>
      </div>
      <div class="quiz-prog"><div class="quiz-prog-fill" style="width: ${pct}%"></div></div>
      <div class="quiz-q">${esc(q.q)}</div>
      <div class="quiz-opts" id="quiz-opts">
        ${q.opts.map((opt, i) => `<button class="quiz-opt" data-idx="${i}">${esc(opt.toString())}</button>`).join('')}
      </div>
      <div class="quiz-expl hidden" id="quiz-expl"></div>
      <div class="quiz-footer">
        <button class="btn btn-s" id="quiz-quit-btn">Quit Quiz</button>
        <button class="btn btn-p hidden" id="quiz-next-btn">Next Question →</button>
      </div>
    `;

    $('#quiz-quit-btn').addEventListener('click', quitQuiz);
    
    $$('.quiz-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        if(btn.classList.contains('disabled')) return;
        const selected = parseInt(btn.dataset.idx);
        const correct = q.ans;
        
        $$('.quiz-opt').forEach(b => b.classList.add('disabled'));
        
        if(selected === correct) {
          btn.classList.add('correct');
          currentScore++;
        } else {
          btn.classList.add('wrong');
          $$('.quiz-opt')[correct].classList.add('correct');
        }

        const expl = $('#quiz-expl');
        expl.innerHTML = esc(q.expl);
        expl.classList.remove('hidden');

        $('#quiz-next-btn').classList.remove('hidden');
        $('#quiz-next-btn').addEventListener('click', () => {
          currentIdx++;
          renderQuestion();
        });
      });
    });
  }

  function endQuiz(){
    const total = currentQuestions.length;
    progress[currentQuizKey] = { score: currentScore, total: total };
    LS.set('quiz_prog', progress);

    // Update streak
    const td = todayStr();
    if(streak.date !== td) {
      streak.count++;
      streak.date = td;
      LS.set('quiz_streak', streak);
    }

    updateStats();

    const active = $('#quiz-active');
    active.innerHTML = `
      <div class="quiz-result-box">
        <h2 style="font-family:'Outfit',sans-serif;font-size:1.5rem;margin-bottom:10px">Quiz Complete!</h2>
        <div class="quiz-score-big">${currentScore} / ${total}</div>
        <p class="quiz-result-msg">${currentScore > total * 0.7 ? 'Great job!' : 'Keep practicing!'}</p>
        <button class="btn btn-p" id="quiz-return-btn" style="margin-top:24px">Back to Quizzes</button>
      </div>
    `;

    $('#quiz-return-btn').addEventListener('click', quitQuiz);
  }

  function quitQuiz(){
    $('#quiz-active').classList.add('hidden');
    $('#quiz-select').classList.remove('hidden');
    renderGrid(activeFilter);
  }

  return{init};
})();

// ============================================================
// YOUTUBE VIDEOS — Curated + Live API
// ============================================================
const Videos=(()=>{

  const VIDEO_DB=[
    // MATH
    {id:'yB8g-sRkikg',title:'Fractions and Decimals',channel:'Math Antics',subject:'math',level:'middle',tags:['fractions']},
    {id:'GNcFjFmqEc8',title:'Quadratic Formula',channel:'BriTheMathGuy',subject:'math',level:'high',tags:['algebra']},
    {id:'WUvTyaaNkzM',title:'Essence of Calculus',channel:'3Blue1Brown',subject:'math',level:'college',tags:['calculus']},
    {id:'7UJ4CFR1-lk',title:'MIT Linear Algebra: Lecture 1',channel:'MIT OpenCourseWare',subject:'math',level:'college',tags:['linear algebra']},
    {id:'3d6DsjIBzJ4',title:'Limits and Derivatives',channel:'3Blue1Brown',subject:'math',level:'college',tags:['limits']},

    // PHYSICS
    {id:'w3BhzYI6zXU',title:'Newton\'s Laws of Motion',channel:'CrashCourse',subject:'physics',level:'middle',tags:['motion']},
    {id:'uQSoaiGMnk4',title:'Thermodynamics',channel:'CrashCourse',subject:'physics',level:'high',tags:['thermodynamics']},
    {id:'ZHQdVFBef5U',title:'Cosmology and the Universe',channel:'PBS Space Time',subject:'physics',level:'college',tags:['cosmology']},
    {id:'y8MZ_K53A5A',title:'The Geometry of Quantum Gravity',channel:'PBS Space Time',subject:'physics',level:'college',tags:['quantum']},
    {id:'ke6tN4B9XkM',title:'The Physics of Black Holes',channel:'PBS Space Time',subject:'physics',level:'college',tags:['astrophysics']},

    // BIOLOGY
    {id:'H8WJ2KENlK0',title:'Photosynthesis',channel:'CrashCourse',subject:'biology',level:'middle',tags:['plants']},
    {id:'QnQe0xW_JY4',title:'DNA Structure & Replication',channel:'CrashCourse',subject:'biology',level:'high',tags:['dna']},
    {id:'Z4q_H0NSh3M',title:'Cell Membranes & Transport',channel:'MIT OpenCourseWare',subject:'biology',level:'college',tags:['cells']},
    {id:'z5E3_60B2P0',title:'Recombinant DNA & Gene Cloning',channel:'Bozeman Science',subject:'biology',level:'college',tags:['cloning']},
    {id:'tdD1-21l05w',title:'Advanced Molecular Genetics',channel:'Professor Dave Explains',subject:'biology',level:'college',tags:['genetics']},

    // CHEMISTRY
    {id:'bka20Q9TN6M',title:'The Periodic Table',channel:'CrashCourse',subject:'chemistry',level:'middle',tags:['elements']},
    {id:'FSyAehMdpyI',title:'Chemical Bonds',channel:'CrashCourse',subject:'chemistry',level:'high',tags:['bonds']},
    {id:'IQpOoRTSI24',title:'Electrochemistry & Batteries',channel:'CrashCourse',subject:'chemistry',level:'college',tags:['redox']},
    {id:'GqE1H759W8U',title:'MIT Organic Chemistry: Lecture 1',channel:'MIT OpenCourseWare',subject:'chemistry',level:'college',tags:['organic']},
    {id:'V5w8_hN85vI',title:'Introduction to NMR Spectroscopy',channel:'Professor Dave Explains',subject:'chemistry',level:'college',tags:['spectroscopy']},

    // CS
    {id:'PkZNo7MFNFg',title:'Learn JavaScript Beginner',channel:'freeCodeCamp',subject:'cs',level:'middle',tags:['javascript']},
    {id:'nLRL_NcnK-4',title:'HTML & CSS Full Course',channel:'SuperSimpleDev',subject:'cs',level:'high',tags:['web']},
    {id:'y62zj91yP2Y',title:'Harvard CS50: Lecture 0',channel:'Harvard CS50',subject:'cs',level:'college',tags:['basics']},
    {id:'RbsOUyNT0_0',title:'Big O Notation Explained',channel:'Computerphile',subject:'cs',level:'college',tags:['algorithms']},
    {id:'W6NZfCJ1SN8',title:'REST APIs & Microservices',channel:'IBM Technology',subject:'cs',level:'college',tags:['apis']},

    // HISTORY
    {id:'Yocja_N5s1I',title:'Ancient Egypt',channel:'CrashCourse',subject:'history',level:'middle',tags:['egypt']},
    {id:'xY0Ig0iYBkA',title:'The American Revolution',channel:'OverSimplified',subject:'history',level:'high',tags:['usa']},
    {id:'DwKPFT-RioU',title:'WW2 — OverSimplified',channel:'OverSimplified',subject:'history',level:'college',tags:['ww2']},
    {id:'gZt9TfCypB4',title:'The Pax Romana',channel:'CrashCourse',subject:'history',level:'college',tags:['rome']},
    {id:'yJ52sXm-4r8',title:'The Cold War Era',channel:'CrashCourse',subject:'history',level:'college',tags:['cold war']},

    // LITERATURE
    {id:'6Pqtk0JyRM4',title:'Romeo and Juliet',channel:'CrashCourse',subject:'literature',level:'middle',tags:['romeo']},
    {id:'pYgbDITtfHo',title:'1984 by George Orwell',channel:'CrashCourse',subject:'literature',level:'high',tags:['orwell']},
    {id:'G3e-cpL7ofc',title:'How to Analyze Literature',channel:'TED-Ed',subject:'literature',level:'college',tags:['analysis']},
    {id:'y7S6V62p9V8',title:'Literary Theory & Criticism',channel:'Yale Courses',subject:'literature',level:'college',tags:['criticism']},
    {id:'A9-Yv86q4c8',title:'Understanding Shakespeare\'s Hamlet',channel:'CrashCourse',subject:'literature',level:'college',tags:['shakespeare']},

    // ECONOMICS
    {id:'3ez10ADR_gM',title:'Intro to Economics',channel:'CrashCourse',subject:'economics',level:'middle',tags:['basics']},
    {id:'g9aDizJKKAg',title:'Supply and Demand Curves',channel:'Khan Academy',subject:'economics',level:'high',tags:['supply']},
    {id:'IPbtPI0wru0',title:'Game Theory & Nash Equilibrium',channel:'Primer',subject:'economics',level:'college',tags:['game theory']},
    {id:'MHS-B-Uldfs',title:'Yale Game Theory: Lecture 1',channel:'Yale Courses',subject:'economics',level:'college',tags:['yale']},
    {id:'1qKpHI_6v5E',title:'Monetary Policy & Central Banks',channel:'Khan Academy',subject:'economics',level:'college',tags:['macro']},

    // PSYCHOLOGY
    {id:'128Ts5r9NRE',title:'How Your Brain Works',channel:'TED-Ed',subject:'psychology',level:'middle',tags:['brain']},
    {id:'vo4pMVb0R6M',title:'Intro to Psychology',channel:'CrashCourse',subject:'psychology',level:'high',tags:['intro']},
    {id:'NNnIGh9g6fA',title:'The Stanford Prison Experiment',channel:'Vsauce',subject:'psychology',level:'college',tags:['experiment']},
    {id:'P38s88s5Y10',title:'Yale Intro to Psychology: Lecture 1',channel:'Yale Courses',subject:'psychology',level:'college',tags:['yale']},
    {id:'R-sVz_n1Y8c',title:'Neuroscience of Decision Making',channel:'TEDx',subject:'psychology',level:'college',tags:['brain']},

    // PHILOSOPHY
    {id:'BNYJQaZUDrI',title:'What is Philosophy?',channel:'CrashCourse',subject:'philosophy',level:'middle',tags:['intro']},
    {id:'kBdfcR-8hEY',title:'The Trolley Problem',channel:'TED-Ed',subject:'philosophy',level:'high',tags:['ethics']},
    {id:'wM6r4oeP_WI',title:'Determinism vs Free Will',channel:'CrashCourse',subject:'philosophy',level:'college',tags:['free will']},
    {id:'5C-s4JrymKM',title:'Plato\'s Republic & Allegories',channel:'CrashCourse',subject:'philosophy',level:'college',tags:['plato']},
    {id:'p2J7wSuFRl8',title:'Yale Lecture on Death & Absurdism',channel:'Yale Courses',subject:'philosophy',level:'college',tags:['existentialism']},

    // BUSINESS
    {id:'g9aDizJKKAg',title:'Intro to Business',channel:'CrashCourse',subject:'business',level:'middle',tags:['business']},
    {id:'zcJM2AILs1w',title:'How to Start a Business',channel:'Ali Abdaal',subject:'business',level:'high',tags:['startup']},
    {id:'fRtoUe9Iq1E',title:'Business Model Canvas',channel:'Strategyzer',subject:'business',level:'college',tags:['strategy']},
    {id:'9yvK_t-v8f8',title:'Blue Ocean Strategy Explained',channel:'Harvard Business Review',subject:'business',level:'college',tags:['management']},
    {id:'W7q8_hN85vI',title:'Corporate Finance 101',channel:'Professor Dave Explains',subject:'business',level:'college',tags:['finance']},

    // MARKETING
    {id:'r2hYn-N5cAE',title:'Digital Marketing Basics',channel:'Simplilearn',subject:'marketing',level:'middle',tags:['marketing']},
    {id:'Z7P2A3xKj_g',title:'What is Branding?',channel:'The Futur',subject:'marketing',level:'high',tags:['branding']},
    {id:'bixR-KIJKYM',title:'Advanced SEO Strategy',channel:'Ahrefs',subject:'marketing',level:'college',tags:['seo']},
    {id:'hXFfK-v8f8Y',title:'HubSpot Inbound Marketing Strategy',channel:'HubSpot Academy',subject:'marketing',level:'college',tags:['strategy']},

    // ENGINEERING
    {id:'s1i-dnAH9Y4',title:'What is Engineering?',channel:'CrashCourse',subject:'engineering',level:'middle',tags:['engineering']},
    {id:'Y8o1J-TqjO8',title:'Civil Engineering',channel:'Practical Engineering',subject:'engineering',level:'high',tags:['civil']},
    {id:'tLz7q1-b55E',title:'Mechanical Engineering Principles',channel:'Real Engineering',subject:'engineering',level:'college',tags:['mechanical']},
    {id:'gZNuXYgE_eE',title:'Structural Failures Explained',channel:'Practical Engineering',subject:'engineering',level:'college',tags:['structural']},
    {id:'ZK3O402wf1c',title:'Aerodynamics & Fluid Dynamics',channel:'Real Engineering',subject:'engineering',level:'college',tags:['aerospace']},

    // MEDICINE
    {id:'xZl9KqXvT9M',title:'Introduction to Anatomy',channel:'CrashCourse',subject:'medicine',level:'middle',tags:['anatomy']},
    {id:'QVCjdNxJreE',title:'How the Immune System Works',channel:'Kurzgesagt',subject:'medicine',level:'high',tags:['immune']},
    {id:'G2trm-8B0cE',title:'How Medicine Gets Approved',channel:'SciShow',subject:'medicine',level:'college',tags:['fda']},
    {id:'FN3nL_PzUa8',title:'Endocrine System Physiology',channel:'Osmosis',subject:'medicine',level:'college',tags:['physiology']},

    // LAW
    {id:'FwA7B7PZc50',title:'The Criminal Justice System',channel:'CrashCourse',subject:'law',level:'middle',tags:['criminal']},
    {id:'8Oa1a6xM5eY',title:'Introduction to Constitutional Law',channel:'CrashCourse',subject:'law',level:'high',tags:['constitution']},
    {id:'8X1O6L6v6F4',title:'How to Read a Case',channel:'Law School',subject:'law',level:'college',tags:['reading']},
    {id:'mQ9v6z6aW0k',title:'Introduction to Contracts: Lecture 1',channel:'Harvard Law School',subject:'law',level:'college',tags:['contracts']}
  ];

  let watched=[];
  let activeFilter='all';
  let activeLevel='all';

  function init(){
    watched=LS.get('vids_watched',[]);
    updateStats();
    renderGrid(VIDEO_DB);

    // Subject Tags
    $$('.yt-tag').forEach(t=>t.addEventListener('click',()=>{
      $$('.yt-tag').forEach(x=>x.classList.remove('active'));t.classList.add('active');
      activeFilter=t.dataset.q;
      doFilter();
    }));

    // Level Tags
    $$('.yt-level-tag').forEach(t=>t.addEventListener('click',()=>{
      $$('.yt-level-tag').forEach(x=>x.classList.remove('active'));t.classList.add('active');
      activeLevel=t.dataset.lvl;
      doFilter();
    }));

    // Player close
    $('#yt-player-close').addEventListener('click',()=>{
      $('#yt-player').classList.remove('open');
      $('#yt-iframe').src='';
    });
  }

  function doFilter(){
    let result = VIDEO_DB;
    if(activeFilter !== 'all'){
      result = result.filter(v => v.subject === activeFilter);
    }
    if(activeLevel !== 'all'){
      result = result.filter(v => v.level === activeLevel);
    }
    renderGrid(result);
  }

  function renderGrid(videos){
    const grid=$('#yt-grid');
    if(videos.length===0){
      grid.innerHTML=`<div class="yt-empty"><div class="ic">🔍</div><p style="font-size:.95rem;font-weight:600">No videos found</p><p style="font-size:.82rem">Try a different search or subject filter.</p></div>`;
      return;
    }
    grid.innerHTML=videos.map((v,i)=>{
      const isWatched=watched.includes(v.id);
      return `
        <div class="yt-card" data-id="${v.id}" data-title="${esc(v.title)}" style="animation-delay:${Math.min(i*0.03,0.6)}s">
          <div class="yt-thumb-wrap">
            <img class="yt-thumb" src="https://img.youtube.com/vi/${v.id}/mqdefault.jpg" alt="" loading="lazy">
            <div class="yt-play-overlay"><div class="yt-play-icon">▶</div></div>
          </div>
          <div class="yt-info">
            <div class="yt-title">${esc(v.title)}</div>
            <div class="yt-channel">${esc(v.channel)}</div>
            <div class="yt-meta">
              <span class="yt-meta-badge">${v.subject.toUpperCase()}</span>
              ${v.tags.slice(0,2).map(t=>`<span class="yt-meta-badge">${esc(t)}</span>`).join('')}
              ${isWatched?'<span class="yt-meta-badge" style="background:var(--success-dim);color:var(--success)">✓ Watched</span>':''}
            </div>
          </div>
        </div>`;
    }).join('');

    grid.querySelectorAll('.yt-card').forEach(card=>{
      card.addEventListener('click',()=>{
        const vid=card.dataset.id;
        const title=card.dataset.title;
        playVideo(vid,title);
      });
    });
  }

  function playVideo(id,title){
    $('#yt-iframe').src=`https://www.youtube.com/embed/${id}?autoplay=1`;
    $('#yt-player-title').textContent=title;
    $('#yt-player').classList.add('open');

    if(!watched.includes(id)){
      watched.push(id);
      LS.set('vids_watched',watched);
      updateStats();
      const activeTag=document.querySelector('.yt-tag.active');
      if(activeTag) activeFilter=activeTag.dataset.q;
      doFilter();
    }
    document.getElementById('p-vids').scrollTo({top:0,behavior:'smooth'});
  }

  function updateStats(){$('#stat-vids-watched').textContent=watched.length;}

  return{init};
})();

// ============================================================
// PLANNING COCKPIT
// ============================================================
const Planner=(()=>{
  let calDate=new Date();
  let selectedDate=todayStr();
  let events=[];
  let currentView='month';
  let dayViewDate=new Date();
  let weekStart=new Date();

  function init(){
    events=LS.get('events',[]);
    updateEventStat();

    $$('#planner-tabs .tab').forEach(t=>t.addEventListener('click',()=>{
      $$('#planner-tabs .tab').forEach(x=>x.classList.remove('active'));
      t.classList.add('active');
      currentView=t.dataset.view;
      $('#view-month').classList.toggle('hidden',currentView!=='month');
      $('#view-week').classList.toggle('hidden',currentView!=='week');
      $('#view-day').classList.toggle('hidden',currentView!=='day');
      if(currentView==='month')renderMonth();
      else if(currentView==='week')renderWeek();
      else renderDay();
    }));

    $('#cal-prev').addEventListener('click',()=>{calDate.setMonth(calDate.getMonth()-1);renderMonth()});
    $('#cal-next').addEventListener('click',()=>{calDate.setMonth(calDate.getMonth()+1);renderMonth()});
    $('#wk-prev').addEventListener('click',()=>{weekStart.setDate(weekStart.getDate()-7);renderWeek()});
    $('#wk-next').addEventListener('click',()=>{weekStart.setDate(weekStart.getDate()+7);renderWeek()});
    $('#dy-prev').addEventListener('click',()=>{dayViewDate.setDate(dayViewDate.getDate()-1);renderDay()});
    $('#dy-next').addEventListener('click',()=>{dayViewDate.setDate(dayViewDate.getDate()+1);renderDay()});

    $('#btn-add-event').addEventListener('click',()=>{$('#ev-date').value=selectedDate;Nav.openModal('modal-event')});
    $('#event-close').addEventListener('click',()=>Nav.closeModal('modal-event'));
    $('#event-cancel').addEventListener('click',()=>Nav.closeModal('modal-event'));
    $('#event-form').addEventListener('submit',e=>{
      e.preventDefault();
      const ev={id:uid(),title:$('#ev-title').value.trim(),date:$('#ev-date').value,time:$('#ev-time').value,duration:parseInt($('#ev-duration').value)||60,color:$('#ev-color').value};
      if(!ev.title)return;
      events.push(ev);save();
      Nav.closeModal('modal-event');$('#event-form').reset();
      renderMonth();renderEvents();updateEventStat();
    });

    const now=new Date();
    const dow=now.getDay();
    weekStart=new Date(now);
    weekStart.setDate(now.getDate()-(dow===0?6:dow-1));
    renderMonth();renderEvents();
  }

  function save(){LS.set('events',events)}
  function updateEventStat(){$('#stat-events').textContent=events.length}
  function fmtDate(y,m,d){const x=new Date(y,m,d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`}
  function fmtTime(t){if(!t)return '';const[h,m]=t.split(':');const hr=parseInt(h);return `${hr>12?hr-12:hr||12}:${m} ${hr>=12?'PM':'AM'}`}

  function renderMonth(){
    const y=calDate.getFullYear(),m=calDate.getMonth();
    $('#cal-title').textContent=new Date(y,m,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
    const grid=$('#cal-days');grid.innerHTML='';
    const first=new Date(y,m,1);let start=first.getDay()-1;if(start<0)start=6;
    const dim=new Date(y,m+1,0).getDate();
    const dip=new Date(y,m,0).getDate();
    const td=todayStr();

    for(let i=start-1;i>=0;i--){const d=dip-i;grid.appendChild(mkDay(d,fmtDate(y,m-1,d),true))}
    for(let d=1;d<=dim;d++){const ds=fmtDate(y,m,d);const c=mkDay(d,ds,false);if(ds===td)c.classList.add('today');if(ds===selectedDate)c.classList.add('selected');if(events.some(e=>e.date===ds))c.classList.add('has-ev');grid.appendChild(c)}
    const rem=grid.children.length%7===0?0:7-(grid.children.length%7);
    for(let d=1;d<=rem;d++){grid.appendChild(mkDay(d,fmtDate(y,m+1,d),true))}
  }

  function mkDay(d,ds,other){
    const btn=document.createElement('button');
    btn.className='cal-day'+(other?' other':'');btn.textContent=d;
    btn.addEventListener('click',()=>{selectedDate=ds;renderMonth();renderEvents()});
    return btn;
  }

  function renderEvents(){
    const list=$('#cal-events');
    const dayEvs=events.filter(e=>e.date===selectedDate).sort((a,b)=>a.time.localeCompare(b.time));
    if(!dayEvs.length){list.innerHTML='<p style="font-size:.82rem;color:var(--text-tertiary);text-align:center;padding:10px">No events for this day</p>';return}
    list.innerHTML=dayEvs.map(e=>`
      <div class="cal-ev" style="border-left-color:${e.color||'var(--accent)'}">
        <span class="cal-ev-time" style="color:${e.color||'var(--accent)'}">${fmtTime(e.time)}</span>
        <span class="cal-ev-title">${esc(e.title)}</span>
        <span style="font-size:.7rem;color:var(--text-tertiary)">${e.duration}min</span>
        <button class="cal-ev-del" data-id="${e.id}">×</button>
      </div>`).join('');
    list.querySelectorAll('.cal-ev-del').forEach(b=>b.addEventListener('click',()=>{
      events=events.filter(e=>e.id!==b.dataset.id);save();renderMonth();renderEvents();updateEventStat();
    }));
  }

  function renderWeek(){
    const grid=$('#week-grid');grid.innerHTML='';
    const ws=new Date(weekStart);
    const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const td=todayStr();
    const endDate=new Date(ws);endDate.setDate(ws.getDate()+6);
    $('#wk-title').textContent=`${ws.toLocaleDateString('en-US',{month:'short',day:'numeric'})} – ${endDate.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}`;
    for(let i=0;i<7;i++){
      const d=new Date(ws);d.setDate(ws.getDate()+i);
      const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      const col=document.createElement('div');col.className='week-col';
      const head=document.createElement('div');head.className='week-col-head'+(ds===td?' today':'');
      head.textContent=`${days[i]} ${d.getDate()}`;col.appendChild(head);
      events.filter(e=>e.date===ds).sort((a,b)=>a.time.localeCompare(b.time)).forEach(e=>{
        const ev=document.createElement('div');ev.className='week-ev';ev.style.borderLeft=`3px solid ${e.color||'var(--accent)'}`;
        ev.textContent=`${fmtTime(e.time)} ${e.title}`;col.appendChild(ev);
      });
      grid.appendChild(col);
    }
  }

  function renderDay(){
    const d=dayViewDate;
    const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    $('#dy-title').textContent=d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    const timeline=$('#day-timeline');timeline.innerHTML='';
    const dayEvs=events.filter(e=>e.date===ds);
    for(let h=6;h<=23;h++){
      const row=document.createElement('div');row.className='day-hour';
      const lbl=document.createElement('div');lbl.className='day-hour-label';
      lbl.textContent=`${h>12?h-12:h||12}${h>=12?'PM':'AM'}`;
      const slot=document.createElement('div');slot.className='day-hour-slot';
      const hourStr=String(h).padStart(2,'0');
      dayEvs.filter(e=>e.time&&e.time.startsWith(hourStr)).forEach(e=>{
        const ev=document.createElement('div');ev.className='day-hour-ev';ev.style.borderLeftColor=e.color||'var(--accent)';
        ev.textContent=`${e.title} (${e.duration}min)`;slot.appendChild(ev);
      });
      row.appendChild(lbl);row.appendChild(slot);timeline.appendChild(row);
    }
  }

  return{init};
})();

// ============================================================
// FOCUS TIMER
// ============================================================
const Timer=(()=>{
  let total=25*60,remain=25*60,running=false,interval=null,sessions=0,focusToday=0;
  let mode='focus';
  const circ=2*Math.PI*88;

  function init(){
    const saved=LS.get('focus_today',{date:todayStr(),sec:0});
    if(saved.date===todayStr())focusToday=saved.sec;
    sessions=LS.get('timer_sessions',{date:todayStr(),n:0});
    if(sessions.date!==todayStr())sessions={date:todayStr(),n:0};
    sessions=sessions.n||0;
    updateDisplay();updateStats();

    $$('.timer-mode').forEach(b=>b.addEventListener('click',()=>{
      if(running)return;
      $$('.timer-mode').forEach(x=>x.classList.remove('active'));b.classList.add('active');
      setDuration(parseInt(b.dataset.m));
    }));
    $('#timer-toggle').addEventListener('click',toggle);
    $('#timer-reset').addEventListener('click',reset);
    $('#timer-skip').addEventListener('click',skip);
  }

  function setDuration(m){total=m*60;remain=total;updateDisplay()}
  function toggle(){running?pause():start()}
  function start(){
    running=true;$('#timer-toggle').textContent='Pause';$('#timer-toggle').classList.remove('btn-glow');
    $('#timer-card').classList.add('timer-active');$('#timer-phase').textContent=mode==='focus'?'Focusing...':'Break';
    interval=setInterval(()=>{
      remain--;
      if(mode==='focus'){focusToday++;LS.set('focus_today',{date:todayStr(),sec:focusToday})}
      updateDisplay();
      if(remain<=0){clearInterval(interval);running=false;onComplete()}
    },1000);
  }
  function pause(){running=false;clearInterval(interval);$('#timer-toggle').textContent='Resume';$('#timer-toggle').classList.add('btn-glow');$('#timer-card').classList.remove('timer-active');$('#timer-phase').textContent='Paused'}
  function reset(){running=false;clearInterval(interval);remain=total;updateDisplay();$('#timer-toggle').textContent='Start Focus';$('#timer-toggle').classList.add('btn-glow');$('#timer-card').classList.remove('timer-active');$('#timer-phase').textContent='Ready'}
  function skip(){clearInterval(interval);running=false;remain=0;onComplete()}

  function onComplete(){
    playBeep();
    if(mode==='focus'){
      sessions++;LS.set('timer_sessions',{date:todayStr(),n:sessions});
      mode='break';const bm=sessions%4===0?15:5;total=bm*60;remain=total;
      $('#timer-phase').textContent='Break Time!';$('#timer-toggle').textContent='Start Break';
    }else{
      mode='focus';total=25*60;remain=total;
      $('#timer-phase').textContent='Ready';$('#timer-toggle').textContent='Start Focus';
    }
    $('#timer-toggle').classList.add('btn-glow');$('#timer-card').classList.remove('timer-active');
    updateDisplay();updateStats();
  }

  function playBeep(){
    try{
      const ctx=new(window.AudioContext||window.webkitAudioContext)();
      const beep=(f,s,d)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(.3,ctx.currentTime+s);g.gain.exponentialRampToValueAtTime(.01,ctx.currentTime+s+d);o.connect(g).connect(ctx.destination);o.start(ctx.currentTime+s);o.stop(ctx.currentTime+s+d)};
      beep(880,0,.2);beep(880,.3,.2);beep(1100,.6,.4);
    }catch{}
  }

  function updateDisplay(){
    const m=Math.floor(remain/60),s=remain%60;
    $('#timer-digits').textContent=`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    const prog=1-(remain/total);$('#timer-fg').style.strokeDasharray=circ;$('#timer-fg').style.strokeDashoffset=circ*(1-prog);
    $('#timer-info').textContent=`Session ${sessions+1} · ${mode==='focus'?'Focus':'Break'}`;
  }
  function updateStats(){$('#stat-focus-h').textContent=(focusToday/3600).toFixed(1)+'h'}

  return{init};
})();

// ============================================================
// NOTES
// ============================================================
const Notes=(()=>{
  let notes=[];
  let activeId=null;

  function init(){
    notes=LS.get('notes',[]);
    if(notes.length===0){
      notes.push({id:uid(),title:'Welcome Note',content:'Start writing your notes here!\n\nYou can create multiple notes using the + button on the left.',updated:Date.now()});
      save();
    }
    activeId=notes[0]?.id;
    renderSidebar();
    loadNote(activeId);

    $('#note-create-btn').addEventListener('click',()=>{
      const n={id:uid(),title:'Untitled Note',content:'',updated:Date.now()};
      notes.unshift(n);save();activeId=n.id;
      renderSidebar();loadNote(n.id);
    });

    const debouncedSave=debounce(()=>{
      const note=notes.find(n=>n.id===activeId);
      if(note){
        note.title=$('#note-title').value||'Untitled';
        note.content=$('#note-textarea').value;
        note.updated=Date.now();
        save();renderSidebar();
        const ind=$('#note-saved-ind');ind.style.opacity='1';setTimeout(()=>ind.style.opacity='0',2000);
      }
    },600);

    $('#note-title').addEventListener('input',debouncedSave);
    $('#note-textarea').addEventListener('input',()=>{
      $('#note-char-count').textContent=`${$('#note-textarea').value.length} characters`;
      debouncedSave();
    });
  }

  function save(){LS.set('notes',notes)}

  // Render Sidebar
  function renderSidebar(){
    const sb=$('#notes-sidebar');
    const createBtn=$('#note-create-btn');
    sb.querySelectorAll('.note-item').forEach(el=>el.remove());
    notes.forEach(n=>{
      const div=document.createElement('div');
      div.className='note-item'+(n.id===activeId?' active':'');
      div.innerHTML=`<span class="note-item-name">${esc(n.title||'Untitled')}</span><button class="note-item-del" data-id="${n.id}">×</button>`;
      div.addEventListener('click',e=>{
        if(e.target.classList.contains('note-item-del'))return;
        activeId=n.id;renderSidebar();loadNote(n.id);
      });
      div.querySelector('.note-item-del').addEventListener('click',e=>{
        e.stopPropagation();
        if(notes.length<=1){alert('Cannot delete the last note');return}
        notes=notes.filter(x=>x.id!==n.id);
        if(activeId===n.id)activeId=notes[0]?.id;
        save();renderSidebar();loadNote(activeId);
      });
      sb.insertBefore(div,createBtn);
    });
  }

  function loadNote(id){
    const note=notes.find(n=>n.id===id);
    if(!note)return;
    $('#note-title').value=note.title;
    $('#note-textarea').value=note.content;
    $('#note-char-count').textContent=`${note.content.length} characters`;
    const d=new Date(note.updated);
    $('#note-date-badge').textContent=d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  }

  return{init};
})();

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded',()=>{
  Nav.init();
  Quiz.init();
  Videos.init();
  Planner.init();
  Timer.init();
  Notes.init();
});

})();
