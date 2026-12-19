"""Shared paths for every script under source/. Nothing here is machine specific.
KR   repo root (the folder that Vercel serves)
KT   source/tests   (harness, suites, package.json -> node_modules)
KFIX source/tests/fixtures
KL   source/landing KLG source/login
KOUT scratch output (screenshots, videos, generated files); override with env KLOZE_OUT"""
import os
SRC = os.path.dirname(os.path.abspath(__file__))
KR = os.path.dirname(SRC)
KT = SRC + '/tests'
KFIX = KT + '/fixtures'
KL = SRC + '/landing'
KLG = SRC + '/login'
KOUT = os.environ.get('KLOZE_OUT') or SRC + '/_out'
os.makedirs(KOUT, exist_ok=True)
