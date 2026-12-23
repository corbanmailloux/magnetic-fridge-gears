import { mount } from 'svelte';
import SpikeHarness from './SpikeHarness.svelte';
import '../app.css';

mount(SpikeHarness, { target: document.getElementById('app')! });
