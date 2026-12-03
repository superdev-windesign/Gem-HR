import { Component } from 'react'
import { RiAlertLine, RiArrowGoBackLine } from '@remixicon/react'

import { Button, Card, CardPanel, EmptyState } from '@windesign-ds/react'

// Catches render-time errors so a crash shows a message instead of a blank screen.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error, info) {
    console.error('UI error:', error, info)
  }
  reset = () => this.setState({ error: null })
  render() {
    if (this.state.error) {
      return (
        <Card variant="framed" className="mx-auto mt-10 max-w-lg">
          <CardPanel>
            <EmptyState
              icon={RiAlertLine}
              title="Something went wrong on this page"
              description={<span className="break-words">{String(this.state.error?.message || this.state.error)}</span>}
              actions={<>
                <Button leadingIcon={RiArrowGoBackLine} onPress={this.reset} variant="secondary">Try again</Button>
                <Button onPress={() => (window.location.href = '/')}>Go to Dashboard</Button>
              </>}
            />
          </CardPanel>
        </Card>
      );
    }
    return this.props.children
  }
}
