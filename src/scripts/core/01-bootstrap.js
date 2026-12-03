

// Referências explícitas aos controles do formulário. Isso evita depender
// do acesso implícito a elementos por seus IDs, que pode falhar em alguns
// navegadores móveis e WebViews e impedir a abertura dos modais.
const modal = document.getElementById('modal');
const fName = document.getElementById('fName');
const fNameSelect = document.getElementById('fNameSelect');
const fMuscle = document.getElementById('fMuscle');
const fEquipment = document.getElementById('fEquipment');
const fEquipmentEdit = document.getElementById('fEquipmentEdit');
const equipmentAddField = document.getElementById('equipmentAddField');
const equipmentEditField = document.getElementById('equipmentEditField');
const fExecution = document.getElementById('fExecution');
const fGrip = document.getElementById('fGrip');
const fSets = document.getElementById('fSets');
const fNote = document.getElementById('fNote');
const fDay = document.getElementById('fDay');
const exerciseForm = document.getElementById('exerciseForm');
let editingWorkout=false;
const addBtn = document.getElementById('addBtn');
const resetBtn = document.getElementById('resetBtn');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const cancelBtn = document.getElementById('cancelBtn');

// ========================================
// TREINOS ORIGINAIS
// ========================================

const initial = {"Segunda":[],"Terça":[],"Quarta":[],"Quinta":[],"Sexta":[],"Sábado":[]};

