from piper import PiperVoice, SynthesisConfig
import numpy as np
def mk(v): return PiperVoice.load(f'{v}/ru_RU-{v}-medium.onnx')
def gen(m,t,ls=1.0): return np.concatenate([c.audio_float_array for c in m.synthesize(t,SynthesisConfig(length_scale=ls,noise_scale=.6,noise_w_scale=.75))]),m.config.sample_rate
