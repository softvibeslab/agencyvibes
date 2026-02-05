// Configuracion de bases de datos Notion
const notionDB = {
  clients: {
    id: '9fa4e7d6-6f76-4a79-b3ad-faaae3c2b026',
    name: 'Clientes CRM',
    url: 'https://www.notion.so/9fa4e7d6-6f76-4a79-b3ad-faaae3c2b026'
  },
  projects: {
    id: 'bbfb46c4-0751-46db-8b94-e8629fba01c2',
    name: 'Proyectos de Marketing',
    url: 'https://www.notion.so/bbfb46c4-0751-46db-8b94-e8629fba01c2'
  },
  campaigns: {
    id: '05c6a0d0-5212-4d7f-88c5-6c0ef222b6a6',
    name: 'Campanas de Marketing',
    url: 'https://www.notion.so/05c6a0d0-5212-4d7f-88c5-6c0ef222b6a6'
  },
  tasks: {
    id: '4bc3c3d8-8f21-4d8b-80a6-7fa96a4e9c18',
    name: 'Tareas de la Agencia',
    url: 'https://www.notion.so/4bc3c3d8-8f21-4d8b-80a6-7fa96a4e9c18'
  },
  billing: {
    id: '15dca9c2-648e-414d-856acc70dfe7a3a1',
    name: 'Facturacion y Pagos',
    url: 'https://www.notion.so/15dca9c2-648e-414d-856acc70dfe7a3a1'
  }
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = notionDB;
}
