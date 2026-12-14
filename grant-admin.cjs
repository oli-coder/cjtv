const { applicationDefault, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

initializeApp({
  credential: applicationDefault(),
  projectId: 'cjtv-830d0',
});

async function main() {
  const uid = process.argv[2];
  if (!uid) throw new Error('Pass the Firebase Auth user UID.');

  const auth = getAuth();
  const user = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, {
    ...user.customClaims,
    role: 'SUPER_ADMIN',
  });

  console.log(`Granted SUPER_ADMIN to ${user.email || uid}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});