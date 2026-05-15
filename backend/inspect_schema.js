const Resume = require('./models/Resume');
const p = Resume.schema.path('learningRoadmap');
console.log('lr:', p ? p.instance : 'none');
console.log('lr caster:', p && p.caster ? p.caster.instance : 'none');
const resources = Resume.schema.path('learningRoadmap.resources');
console.log('res:', resources ? resources.instance : 'none');
console.log('res opts:', resources ? JSON.stringify(resources.options) : 'none');
console.log(Object.keys(Resume.schema.paths).filter((path) => path.startsWith('learningRoadmap')));
