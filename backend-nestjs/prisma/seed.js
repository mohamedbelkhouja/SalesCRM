const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function timeAt(hhmmss) {
  return new Date(`1970-01-01T${hhmmss}.000Z`);
}

async function main() {
  const existingUsers = await prisma.users.count();
  if (existingUsers > 0) {
    console.log('Database already seeded. Skipping seed.');
    return;
  }

  console.log('Seeding SalesCRM PostgreSQL database...');

  // 1. Seed Services
  const serviceConseil = await prisma.services.create({
    data: {
      name: 'Conseil & Audit',
      description: "Audit d'infrastructure et conseil stratégique IT.",
      active: true,
    },
  });

  const serviceDev = await prisma.services.create({
    data: {
      name: 'Développement Logiciel',
      description: "Développement d'applications sur-mesure web et mobiles.",
      active: true,
    },
  });

  const serviceSupport = await prisma.services.create({
    data: {
      name: 'Support & Maintenance',
      description: 'Maintenance corrective, évolutive et support technique 24/7.',
      active: true,
    },
  });

  const serviceFormation = await prisma.services.create({
    data: {
      name: 'Formation Professionnelle',
      description: 'Formations certifiantes aux méthodologies et technos modernes.',
      active: true,
    },
  });

  // 2. Seed Users
  const adminPassword = await bcrypt.hash('admin123', 10);
  const commPassword = await bcrypt.hash('comm123', 10);

  await prisma.users.create({
    data: {
      name: 'Alexandre Admin',
      email: 'admin@crm.com',
      password: adminPassword,
      role: 'admin',
      active: true,
    },
  });

  const jean = await prisma.users.create({
    data: {
      name: 'Jean Commercial',
      email: 'jean@crm.com',
      password: commPassword,
      role: 'commercial',
      active: true,
    },
  });

  const sophie = await prisma.users.create({
    data: {
      name: 'Sophie Commerciale',
      email: 'sophie@crm.com',
      password: commPassword,
      role: 'commercial',
      active: true,
    },
  });

  await prisma.users.create({
    data: {
      name: 'Marc Desactive',
      email: 'marc@crm.com',
      password: commPassword,
      role: 'commercial',
      active: false,
    },
  });

  // 3. Seed Clients
  const client1 = await prisma.clients.create({
    data: {
      commercial_id: jean.id,
      nom: 'Dupont',
      prenom: 'Pierre',
      telephone: '0612345678',
      email: 'pierre.dupont@entreprise.com',
      adresse: '12 Rue de Rivoli',
      region: 'Ile-de-France',
      entreprise: 'Dupont Technologies',
    },
  });

  const client2 = await prisma.clients.create({
    data: {
      commercial_id: jean.id,
      nom: 'Martin',
      prenom: 'Claire',
      telephone: '0687654321',
      email: 'claire.martin@factory.fr',
      adresse: '45 Avenue des Alpes',
      region: 'Auvergne-Rhône-Alpes',
      entreprise: 'Alpes Solutions',
    },
  });

  const client3 = await prisma.clients.create({
    data: {
      commercial_id: jean.id,
      nom: 'Bernard',
      prenom: 'Luc',
      telephone: '0711223344',
      email: 'luc.bernard@innov.org',
      adresse: '8 Place du Capitole',
      region: 'Occitanie',
      entreprise: 'Innov Groupe',
    },
  });

  const client4 = await prisma.clients.create({
    data: {
      commercial_id: sophie.id,
      nom: 'Petit',
      prenom: 'Alice',
      telephone: '0622334455',
      email: 'alice.petit@marketing.com',
      adresse: '104 Rue de la République',
      region: "Provence-Alpes-Côte d'Azur",
      entreprise: 'Azur Pub',
    },
  });

  const client5 = await prisma.clients.create({
    data: {
      commercial_id: sophie.id,
      nom: 'Durand',
      prenom: 'Thomas',
      telephone: '0633445566',
      email: 'thomas.durand@retail.net',
      adresse: '15 Rue de Lille',
      region: 'Hauts-de-France',
      entreprise: 'Retail Nord',
    },
  });

  // 4. Seed Contacts, Rappels & Rendez-vous (Jean)
  const contact1 = await prisma.contacts.create({
    data: {
      client_id: client1.id,
      commercial_id: jean.id,
      service_id: serviceDev.id,
      date_contact: addDays(-10),
      type_contact: 'Appel',
      duree: 15,
      remarque: "Client très intéressé par le développement d'une app mobile.",
      avis: 'Intéressé',
    },
  });

  await prisma.rappels.create({
    data: {
      contact_id: contact1.id,
      client_id: client1.id,
      service_id: serviceDev.id,
      date_rappel: addDays(-8),
      etat: 'Traité',
      raison: null,
    },
  });

  await prisma.rendez_vous.create({
    data: {
      client_id: client1.id,
      commercial_id: jean.id,
      service_id: serviceDev.id,
      contact_id: contact1.id,
      date_rdv: addDays(-7),
      heure: timeAt('14:30:00'),
      etat: 'Réalisé',
      resultat: 'Validé',
      remarque: 'Signature de contrat effectuée.',
    },
  });

  const contact2 = await prisma.contacts.create({
    data: {
      client_id: client2.id,
      commercial_id: jean.id,
      service_id: serviceConseil.id,
      date_contact: addDays(-5),
      type_contact: 'Email',
      duree: 5,
      remarque: "Envoi d'une plaquette commerciale d'audit.",
      avis: 'Intéressé',
    },
  });

  await prisma.rappels.create({
    data: {
      contact_id: contact2.id,
      client_id: client2.id,
      service_id: serviceConseil.id,
      date_rappel: addDays(2),
      etat: 'En attente',
      raison: null,
    },
  });

  const contact3 = await prisma.contacts.create({
    data: {
      client_id: client3.id,
      commercial_id: jean.id,
      service_id: serviceSupport.id,
      date_contact: addDays(-2),
      type_contact: 'Visite',
      duree: 45,
      remarque: 'Réunion sur site. Ils veulent externaliser leur support.',
      avis: 'Intéressé',
    },
  });

  await prisma.rappels.create({
    data: {
      contact_id: contact3.id,
      client_id: client3.id,
      service_id: serviceSupport.id,
      date_rappel: addDays(-1),
      etat: 'Traité',
      raison: null,
    },
  });

  await prisma.rendez_vous.create({
    data: {
      client_id: client3.id,
      commercial_id: jean.id,
      service_id: serviceSupport.id,
      contact_id: contact3.id,
      date_rdv: addDays(3),
      heure: timeAt('10:00:00'),
      etat: 'Planifié',
      resultat: null,
      remarque: "Présentation de l'offre commerciale finale.",
    },
  });

  // 5. Seed Contacts, Rappels & Rendez-vous (Sophie)
  const contact4 = await prisma.contacts.create({
    data: {
      client_id: client4.id,
      commercial_id: sophie.id,
      service_id: serviceFormation.id,
      date_contact: addDays(-12),
      type_contact: 'Appel',
      duree: 20,
      remarque: 'Alerte sur budget de formation annuel épuisé.',
      avis: 'Non intéressé',
    },
  });

  await prisma.rappels.create({
    data: {
      contact_id: contact4.id,
      client_id: client4.id,
      service_id: serviceFormation.id,
      date_rappel: addDays(-10),
      etat: 'Non traité',
      raison: "Budget indisponible cette année. Relancer l'an prochain.",
    },
  });

  const contact5 = await prisma.contacts.create({
    data: {
      client_id: client5.id,
      commercial_id: sophie.id,
      service_id: serviceDev.id,
      date_contact: addDays(-4),
      type_contact: 'Email',
      duree: 10,
      remarque: 'Demande de devis pour refonte e-commerce.',
      avis: 'Intéressé',
    },
  });

  await prisma.rappels.create({
    data: {
      contact_id: contact5.id,
      client_id: client5.id,
      service_id: serviceDev.id,
      date_rappel: addDays(-3),
      etat: 'Traité',
      raison: null,
    },
  });

  await prisma.rendez_vous.create({
    data: {
      client_id: client5.id,
      commercial_id: sophie.id,
      service_id: serviceDev.id,
      contact_id: contact5.id,
      date_rdv: addDays(-2),
      heure: timeAt('11:00:00'),
      etat: 'Réalisé',
      resultat: 'Validé',
      remarque: 'Devis validé. En attente de facturation.',
    },
  });

  console.log('Seed completed! Default accounts: admin@crm.com / admin123, jean@crm.com / comm123');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
