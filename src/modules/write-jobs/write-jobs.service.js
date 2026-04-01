const { AppError } = require('../../core/errors/app-error');
const writeJobsRepository = require('./write-jobs.repository');

const processWriteJobs = async ({ maxJobs = 1 }) => {
  const reservedJobs = await writeJobsRepository.withTransaction((client) =>
    writeJobsRepository.reservePendingJobs(client, maxJobs)
  );

  const processed = [];

  for (const job of reservedJobs) {
    const status = await writeJobsRepository.withTransaction(async (client) => {
      const draft = await writeJobsRepository.getDraftForUpdate(client, job.draft_id);

      if (!draft) {
        await writeJobsRepository.markJobFailed(client, job.id, 'Draft not found');
        return 'failed';
      }

      if (draft.status === 'published') {
        await writeJobsRepository.markJobSucceeded(client, job.id);
        return 'succeeded';
      }

      if (draft.status !== 'approved') {
        await writeJobsRepository.markJobFailed(client, job.id, 'Draft must be approved before publishing');
        return 'failed';
      }

      await writeJobsRepository.markDraftPublished(client, draft.id);
      await writeJobsRepository.insertStateEvent(client, {
        draftId: draft.id,
        fromStatus: 'approved',
        toStatus: 'published',
        actor: 'write-job-worker',
        reason: null
      });
      await writeJobsRepository.markJobSucceeded(client, job.id);

      return 'succeeded';
    });

    processed.push({
      jobId: job.id,
      draftId: job.draft_id,
      status
    });
  }

  return { processed };
};

const getWriteJobById = async (id) => {
  const job = await writeJobsRepository.getWriteJobById(id);

  if (!job) {
    throw new AppError(404, 'not_found', `Write job ${id} was not found`);
  }

  return { job };
};

module.exports = {
  processWriteJobs,
  getWriteJobById
};
