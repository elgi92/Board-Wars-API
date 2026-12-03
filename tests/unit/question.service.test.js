jest.mock('../../src/repositories/question.repository');
jest.mock('../../src/services/question-set.service');

const questionRepository = require('../../src/repositories/question.repository');
const questionSetService = require('../../src/services/question-set.service');
const questionService = require('../../src/services/question.service');

describe('question.service', () => {
  const host = { user_id: 1, role: 'HOST' };

  beforeEach(() => {
    jest.clearAllMocks();
    questionSetService.findOwnedOrFail.mockResolvedValue({ question_set_id: 1, host_id: 1 });
  });

  test('create rejects true_false question with more than 2 choices', async () => {
    await expect(
      questionService.create(
        1,
        { text: 'T/F?', type: 'true_false', choices: ['A', 'B', 'C'], correct_index: 0 },
        host
      )
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_CHOICES' });
  });

  test('create rejects out-of-range correct_index', async () => {
    await expect(
      questionService.create(
        1,
        { text: 'Pick one', type: 'multiple_choice', choices: ['A', 'B'], correct_index: 2 },
        host
      )
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_CORRECT_INDEX' });
  });

  test('create assigns next order_index automatically when omitted', async () => {
    questionRepository.findNextOrderIndex.mockResolvedValue(4);
    questionRepository.createWithChoices.mockResolvedValue({ question_id: 10, order_index: 4 });

    const created = await questionService.create(
      1,
      { text: 'Valid question', type: 'multiple_choice', choices: ['A', 'B', 'C', 'D'], correct_index: 1 },
      host
    );

    expect(questionRepository.createWithChoices).toHaveBeenCalledWith(
      expect.objectContaining({ order_index: 4, time_limit_sec: 30 }),
      ['A', 'B', 'C', 'D']
    );
    expect(created.question_id).toBe(10);
  });
});
