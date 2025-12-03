// Database lock utility to prevent concurrent operations
let isLocked = false;
const lockQueue = [];

const acquireLock = async () => {
  return new Promise((resolve) => {
    if (!isLocked) {
      isLocked = true;
      resolve();
    } else {
      lockQueue.push(resolve);
    }
  });
};

const releaseLock = () => {
  isLocked = false;
  if (lockQueue.length > 0) {
    const next = lockQueue.shift();
    isLocked = true;
    next();
  }
};

const withLock = async (operation) => {
  await acquireLock();
  try {
    return await operation();
  } finally {
    releaseLock();
  }
};

module.exports = { withLock };
