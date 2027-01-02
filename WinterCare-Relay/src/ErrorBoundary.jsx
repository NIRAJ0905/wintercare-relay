import { Component } from 'react';
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  reset = () => { try { localStorage.removeItem('wintercare-v1'); } catch { /* storage blocked */ } location.reload(); };
  render() {
    if (!this.state.failed) return this.props.children;
    return <main role="alert"><h2>Something went wrong</h2><p>Resetting clears the data saved in this browser and restarts the demo.</p><button onClick={this.reset}>Reset and reload</button></main>;
  }
}
