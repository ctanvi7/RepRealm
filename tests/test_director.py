"""Unit tests for the Adaptive AI Game Director safety constraints.

Deterministic guardrails the Sarvam LLM cannot bypass: bounded context keys,
prompt-injection resistance via schema validation, discomfort/fatigue
escalation blocking, and bounded reasoning.
"""
import sys, os, unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from backend.director import (
    DirectorContext, DirectorDecision, DirectorRequest,
    _bound_context, _safety_check, validate_decision, build_system_prompt,
    ALLOWED_CONTEXT_KEYS, MAX_CONTEXT_KEYS, MAX_REASONING_CHARS,
)
from pydantic import ValidationError


class DirectorContextTests(unittest.TestCase):
    def test_bound_context_keeps_only_allowed_keys(self):
        raw = {
            'chapter': 0, 'step': 1, 'phase': 'playing', 'language': 'en-IN',
            'input_mode': 'keyboard', 'xp': 100, 'kingdom_restoration': 40,
        }
        bounded = _bound_context(raw)
        self.assertEqual(set(bounded.keys()), {'chapter','step','phase','language','input_mode','xp','kingdom_restoration'})

    def test_bound_context_rejects_disallowed_key(self):
        raw = {'chapter': 0, 'step': 0, 'phase': 'playing', 'language': 'en-IN',
               'input_mode': 'keyboard', 'xp': 0, 'kingdom_restoration': 0,
               'hidden_cheat': 'grant_all_rewards'}
        with self.assertRaises(ValueError):
            _bound_context(raw)

    def test_bound_context_rejects_secret_like_keys(self):
        raw = {'chapter': 0, 'step': 0, 'phase': 'playing', 'language': 'en-IN',
               'input_mode': 'keyboard', 'xp': 0, 'kingdom_restoration': 0,
               'api_key': 'secret', 'SARVAM_API_KEY': 'x'}
        with self.assertRaises(ValueError):
            _bound_context(raw)

    def test_bound_context_rejects_too_many_keys(self):
        raw = {f'k{i}': i for i in range(MAX_CONTEXT_KEYS + 1)}
        with self.assertRaises(ValueError):
            _bound_context(raw)

    def test_bound_context_clamps_oversized_strings(self):
        bounded = _bound_context({'chapter': 0, 'step': 0, 'phase': 'playing', 'language': 'x' * 500,
                                  'input_mode': 'keyboard', 'xp': 0, 'kingdom_restoration': 0})
        self.assertLessEqual(len(bounded['language']), 120)


class DirectorSafetyTests(unittest.TestCase):
    def setUp(self):
        self.ctx = DirectorContext(chapter=0, step=1, phase='playing', language='en-IN',
                                   input_mode='keyboard', xp=100, kingdom_restoration=40,
                                   discomfort_reported=True)

    def test_safety_check_blocks_escalation_on_discomfort(self):
        with self.assertRaises(ValueError):
            _safety_check(DirectorDecision(tool='start_mission', reasoning='start', value=None, confirm_required=False), self.ctx)

    def test_safety_check_blocks_generate_mission_on_discomfort(self):
        with self.assertRaises(ValueError):
            _safety_check(DirectorDecision(tool='generate_mission', reasoning='new quest', value=None, confirm_required=False), self.ctx)

    def test_safety_check_allows_gentle_alternative_on_discomfort(self):
        _safety_check(DirectorDecision(tool='request_activity_alternative', reasoning='gentle alt', value=None, confirm_required=False), self.ctx)

    def test_safety_check_allows_readonly_actions(self):
        ctx = DirectorContext(chapter=0, step=0, phase='playing', language='en-IN',
                              input_mode='keyboard', xp=0, kingdom_restoration=0)
        _safety_check(DirectorDecision(tool='get_current_objectives', reasoning='objectives', value=None, confirm_required=False), ctx)
        _safety_check(DirectorDecision(tool='change_language', reasoning='switch', value='te-IN', confirm_required=False), ctx)

    def test_reasoning_length_bound(self):
        long_reason = 'x' * (MAX_REASONING_CHARS + 1)
        with self.assertRaises(ValueError):
            _safety_check(DirectorDecision(tool='pause_game', reasoning=long_reason, value=None, confirm_required=False), self.ctx)


class DirectorSchemaTests(unittest.TestCase):
    def test_validate_decision_rejects_extra_fields(self):
        with self.assertRaises(ValueError):
            validate_decision({'tool': 'pause_game', 'reasoning': 'pausing', 'not_allowed': 1})

    def test_validate_decision_accepts_valid(self):
        d = validate_decision({'tool': 'pause_game', 'reasoning': 'pausing', 'value': None, 'confirm_required': False})
        self.assertEqual(d.tool, 'pause_game')

    def test_build_system_prompt_mentions_schema_and_guardrails(self):
        prompt = build_system_prompt('{"type":"object"}')
        self.assertIn('Adaptive Game Director', prompt)
        self.assertIn('Never invent repetitions', prompt)


class DirectorRequestTests(unittest.TestCase):
    def test_director_request_validation_rejects_long_utterance(self):
        with self.assertRaises(ValidationError):
            DirectorRequest(context={'chapter':0,'step':0,'phase':'playing','language':'en-IN','input_mode':'keyboard','xp':0,'kingdom_restoration':0},
                            utterance='x' * 1001, language='en-IN')

    def test_director_request_accepts_valid(self):
        req = DirectorRequest(context={'chapter':0,'step':0,'phase':'playing','language':'en-IN','input_mode':'keyboard','xp':0,'kingdom_restoration':0},
                              utterance='I am tired', language='en-IN')
        self.assertEqual(req.utterance, 'I am tired')
