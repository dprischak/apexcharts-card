import { css, html, LitElement, TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { HomeAssistant, LovelaceCardEditor } from 'custom-card-helpers';
import { ChartCardExternalConfig, ChartCardSeriesExternalConfig, ChartCardYAxisExternal } from './types-config';

@customElement('apexcharts-card-editor')
export class ApexChartsCardEditor extends LitElement implements LovelaceCardEditor {
  @property({ attribute: false }) public hass?: HomeAssistant;

  @state() private _config?: ChartCardExternalConfig;

  @state() private _apexConfigRaw = '';

  @state() private _apexConfigError = '';

  public setConfig(config: ChartCardExternalConfig): void {
    const nextConfig = JSON.parse(JSON.stringify(config || {})) as ChartCardExternalConfig;
    if (!nextConfig.series) {
      nextConfig.series = [];
    }
    this._config = nextConfig;
    this._apexConfigRaw = nextConfig.apex_config ? JSON.stringify(nextConfig.apex_config, null, 2) : '';
    this._apexConfigError = '';
  }

  protected render(): TemplateResult {
    if (!this.hass || !this._config) {
      return html``;
    }

    const config = this._config;
    const header = config.header || {};
    const allSeriesConfig = config.all_series_config || {};

    return html`
      <div class="wrapper">
        <div class="section">
          <h3>General</h3>
          <div class="grid">
            ${this._renderSelect('Chart type', config.chart_type || '', [
              { value: '', label: 'Default' },
              { value: 'line', label: 'line' },
              { value: 'scatter', label: 'scatter' },
              { value: 'pie', label: 'pie' },
              { value: 'donut', label: 'donut' },
              { value: 'radialBar', label: 'radialBar' },
            ], (value) => this._setSimple('chart_type', value))}
            ${this._renderInput('Graph span', config.graph_span || '', (value) => this._setSimple('graph_span', value))}
            ${this._renderInput('Update interval', config.update_interval || '', (value) =>
              this._setSimple('update_interval', value))}
            ${this._renderInput('Update delay', config.update_delay || '', (value) => this._setSimple('update_delay', value))}
            ${this._renderInput('Layout', config.layout || '', (value) => this._setSimple('layout', value))}
            ${this._renderInput('Locale', config.locale || '', (value) => this._setSimple('locale', value))}
          </div>
          ${this._renderCheckbox('Section mode', Boolean(config.section_mode), (checked) =>
            this._setSimple('section_mode', checked))}
          ${this._renderCheckbox('Stacked', Boolean(config.stacked), (checked) => this._setSimple('stacked', checked))}
          ${this._renderCheckbox('Cache', config.cache !== false, (checked) => this._setSimple('cache', checked))}
          ${this._renderCheckbox('12-hour clock', Boolean(config.hours_12), (checked) => this._setSimple('hours_12', checked))}
        </div>

        <div class="section">
          <h3>Header</h3>
          <div class="grid">
            ${this._renderInput('Title', header.title || '', (value) => this._setHeader('title', value))}
          </div>
          ${this._renderCheckbox('Show header', header.show !== false, (checked) => this._setHeader('show', checked))}
          ${this._renderCheckbox('Show states', header.show_states !== false, (checked) =>
            this._setHeader('show_states', checked))}
          ${this._renderCheckbox('Colorize states', Boolean(header.colorize_states), (checked) =>
            this._setHeader('colorize_states', checked))}
          ${this._renderCheckbox('Floating', Boolean(header.floating), (checked) => this._setHeader('floating', checked))}
        </div>

        <div class="section">
          <h3>Series</h3>
          ${config.series.map((series, index) => this._renderSeriesEditor(series, index))}
          <button class="btn" @click=${this._addSeries}>Add series</button>
        </div>

        <div class="section">
          <h3>Y axis</h3>
          ${(config.yaxis || []).map((axis, index) => this._renderYAxisEditor(axis, index))}
          <button class="btn" @click=${this._addYAxis}>Add Y axis</button>
        </div>

        <div class="section">
          <h3>Advanced</h3>
          <label>All series transform</label>
          <textarea
            .value=${allSeriesConfig.transform || ''}
            @input=${(ev: Event) => this._setAllSeriesConfig('transform', this._eventValue(ev))}
          ></textarea>
          <label>All series data generator</label>
          <textarea
            .value=${allSeriesConfig.data_generator || ''}
            @input=${(ev: Event) => this._setAllSeriesConfig('data_generator', this._eventValue(ev))}
          ></textarea>
          <label>Apex config (JSON)</label>
          <textarea .value=${this._apexConfigRaw} @input=${this._onApexConfigInput}></textarea>
          ${this._apexConfigError ? html`<div class="error">${this._apexConfigError}</div>` : html``}
        </div>
      </div>
    `;
  }

  private _renderSeriesEditor(series: ChartCardSeriesExternalConfig, index: number): TemplateResult {
    const groupBy = series.group_by || {};

    return html`
      <div class="subsection">
        <div class="subsection-title">Series ${index + 1}</div>
        <div class="grid">
          ${this._renderSelect(
            'Entity',
            series.entity || '',
            this._buildEntityOptions(this._entityIds, series.entity),
            (value) => this._setSeries(index, 'entity', value),
          )}
          ${this._renderInput('Name', series.name || '', (value) => this._setSeries(index, 'name', value))}
          ${this._renderSelect(
            'Type',
            series.type || '',
            [
              { value: '', label: 'Default' },
              { value: 'line', label: 'line' },
              { value: 'area', label: 'area' },
              { value: 'column', label: 'column' },
            ],
            (value) => this._setSeries(index, 'type', value),
          )}
          ${this._renderInput('Color', series.color || '', (value) => this._setSeries(index, 'color', value))}
          ${this._renderInput('Y axis id', series.yaxis_id || '', (value) => this._setSeries(index, 'yaxis_id', value))}
          ${this._renderInput('Group by duration', groupBy.duration || '', (value) => this._setSeriesGroupBy(index, 'duration', value))}
          ${this._renderSelect(
            'Group by func',
            groupBy.func || '',
            [
              { value: '', label: 'Default' },
              { value: 'raw', label: 'raw' },
              { value: 'avg', label: 'avg' },
              { value: 'min', label: 'min' },
              { value: 'max', label: 'max' },
              { value: 'last', label: 'last' },
              { value: 'first', label: 'first' },
              { value: 'sum', label: 'sum' },
              { value: 'median', label: 'median' },
              { value: 'delta', label: 'delta' },
              { value: 'diff', label: 'diff' },
            ],
            (value) => this._setSeriesGroupBy(index, 'func', value),
          )}
          ${this._renderSelect(
            'Group by fill',
            groupBy.fill || '',
            [
              { value: '', label: 'Default' },
              { value: 'null', label: 'null' },
              { value: 'last', label: 'last' },
              { value: 'zero', label: 'zero' },
            ],
            (value) => this._setSeriesGroupBy(index, 'fill', value),
          )}
        </div>
        <label>Transform</label>
        <textarea .value=${series.transform || ''} @input=${(ev: Event) => this._setSeries(index, 'transform', this._eventValue(ev))}></textarea>
        <label>Data generator</label>
        <textarea
          .value=${series.data_generator || ''}
          @input=${(ev: Event) => this._setSeries(index, 'data_generator', this._eventValue(ev))}
        ></textarea>
        <button class="btn danger" @click=${() => this._removeSeries(index)}>Remove series</button>
      </div>
    `;
  }

  private get _entityIds(): string[] {
    if (!this.hass) {
      return [];
    }
    return Object.keys(this.hass.states).sort((entityA, entityB) => entityA.localeCompare(entityB));
  }

  private _buildEntityOptions(entityIds: string[], selectedEntity?: string): { value: string; label: string }[] {
    const options = [{ value: '', label: 'Select an entity' }, ...entityIds.map((entity) => ({ value: entity, label: entity }))];
    if (selectedEntity && !entityIds.includes(selectedEntity)) {
      options.push({ value: selectedEntity, label: `${selectedEntity} (not found)` });
    }
    return options;
  }

  private _renderYAxisEditor(axis: ChartCardYAxisExternal, index: number): TemplateResult {
    return html`
      <div class="subsection">
        <div class="subsection-title">Y axis ${index + 1}</div>
        <div class="grid">
          ${this._renderInput('Id', axis.id || '', (value) => this._setYAxis(index, 'id', value))}
          ${this._renderInput('Min', axis.min?.toString() || '', (value) => this._setYAxis(index, 'min', value))}
          ${this._renderInput('Max', axis.max?.toString() || '', (value) => this._setYAxis(index, 'max', value))}
          ${this._renderInput('Decimals', axis.decimals?.toString() || '', (value) => this._setYAxis(index, 'decimals', value))}
          ${this._renderInput('Align to', axis.align_to?.toString() || '', (value) => this._setYAxis(index, 'align_to', value))}
        </div>
        ${this._renderCheckbox('Show axis', axis.show !== false, (checked) => this._setYAxis(index, 'show', checked))}
        ${this._renderCheckbox('Opposite', Boolean(axis.opposite), (checked) => this._setYAxis(index, 'opposite', checked))}
        <button class="btn danger" @click=${() => this._removeYAxis(index)}>Remove Y axis</button>
      </div>
    `;
  }

  private _renderInput(label: string, value: string, onInput: (value: string) => void): TemplateResult {
    return html`
      <label>
        ${label}
        <input .value=${value} @input=${(ev: Event) => onInput(this._eventValue(ev))} />
      </label>
    `;
  }

  private _renderSelect(
    label: string,
    value: string,
    options: { value: string; label: string }[],
    onInput: (value: string) => void,
  ): TemplateResult {
    return html`
      <label>
        ${label}
        <select .value=${value} @change=${(ev: Event) => onInput(this._eventValue(ev))}>
          ${options.map((option) => html`<option value=${option.value}>${option.label}</option> `)}
        </select>
      </label>
    `;
  }

  private _renderCheckbox(label: string, value: boolean, onChange: (value: boolean) => void): TemplateResult {
    return html`
      <label class="checkbox">
        <input type="checkbox" .checked=${value} @change=${(ev: Event) => onChange((ev.target as HTMLInputElement).checked)} />
        ${label}
      </label>
    `;
  }

  private _eventValue(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }

  private _setSimple(key: keyof ChartCardExternalConfig, value: unknown): void {
    if (!this._config) return;
    const next = { ...this._config };
    if (typeof value === 'string' && value.trim() === '') {
      delete next[key];
    } else {
      (next as Record<string, unknown>)[key] = value;
    }
    this._emit(next);
  }

  private _setHeader(key: string, value: unknown): void {
    if (!this._config) return;
    const header = { ...(this._config.header || {}) } as Record<string, unknown>;
    if (typeof value === 'string' && value.trim() === '') {
      delete header[key];
    } else {
      header[key] = value;
    }
    const next = { ...this._config, header };
    this._emit(next);
  }

  private _setAllSeriesConfig(key: string, value: unknown): void {
    if (!this._config) return;
    const allSeriesConfig = { ...(this._config.all_series_config || {}) } as Record<string, unknown>;
    if (typeof value === 'string' && value.trim() === '') {
      delete allSeriesConfig[key];
    } else {
      allSeriesConfig[key] = value;
    }
    const next = { ...this._config };
    if (Object.keys(allSeriesConfig).length === 0) {
      delete next.all_series_config;
    } else {
      next.all_series_config = allSeriesConfig;
    }
    this._emit(next);
  }

  private _setSeries(index: number, key: string, value: unknown): void {
    if (!this._config) return;
    const series = this._config.series.map((entry) => ({ ...entry }));
    const target = { ...series[index] };
    const editableTarget = target as Record<string, unknown>;
    if (typeof value === 'string' && value.trim() === '') {
      delete editableTarget[key];
    } else {
      editableTarget[key] = value;
    }
    series[index] = target;
    this._emit({ ...this._config, series });
  }

  private _setSeriesGroupBy(index: number, key: string, value: unknown): void {
    if (!this._config) return;
    const series = this._config.series.map((entry) => ({ ...entry }));
    const target = { ...series[index] };
    const editableTarget = target as Record<string, unknown>;
    const groupBy = { ...(series[index].group_by || {}) } as Record<string, unknown>;
    if (typeof value === 'string' && value.trim() === '') {
      delete groupBy[key];
    } else {
      groupBy[key] = value;
    }
    if (Object.keys(groupBy).length === 0) {
      delete editableTarget.group_by;
    } else {
      editableTarget.group_by = groupBy;
    }
    series[index] = target;
    this._emit({ ...this._config, series });
  }

  private _setYAxis(index: number, key: string, value: unknown): void {
    if (!this._config) return;
    const yaxis = (this._config.yaxis || []).map((entry) => ({ ...entry }));
    const target = { ...yaxis[index] } as Record<string, unknown>;
    const normalizedValue = this._normalizeYAxisValue(key, value);
    if (normalizedValue === undefined) {
      delete target[key];
    } else {
      target[key] = normalizedValue;
    }
    yaxis[index] = target as ChartCardYAxisExternal;
    this._emit({ ...this._config, yaxis });
  }

  private _normalizeYAxisValue(key: string, value: unknown): unknown {
    if (key === 'show' || key === 'opposite') {
      return value;
    }
    if (typeof value !== 'string') {
      return value;
    }
    if (value.trim() === '') {
      return undefined;
    }
    if (key === 'min' || key === 'max') {
      if (value === 'auto') {
        return value;
      }
      const numericValue = Number(value);
      return Number.isNaN(numericValue) ? value : numericValue;
    }
    if (key === 'decimals' || key === 'align_to') {
      const numericValue = Number(value);
      return Number.isNaN(numericValue) ? undefined : numericValue;
    }
    return value;
  }

  private _addSeries(): void {
    if (!this._config) return;
    const series = [...this._config.series, { entity: '' } as ChartCardSeriesExternalConfig];
    this._emit({ ...this._config, series });
  }

  private _removeSeries(index: number): void {
    if (!this._config) return;
    const series = this._config.series.filter((_, i) => i !== index);
    this._emit({ ...this._config, series });
  }

  private _addYAxis(): void {
    if (!this._config) return;
    const yaxis = [...(this._config.yaxis || []), {} as ChartCardYAxisExternal];
    this._emit({ ...this._config, yaxis });
  }

  private _removeYAxis(index: number): void {
    if (!this._config) return;
    const yaxis = (this._config.yaxis || []).filter((_, i) => i !== index);
    this._emit({ ...this._config, yaxis: yaxis.length ? yaxis : undefined });
  }

  private _onApexConfigInput(ev: Event): void {
    if (!this._config) return;
    const rawValue = this._eventValue(ev);
    this._apexConfigRaw = rawValue;
    if (!rawValue.trim()) {
      this._apexConfigError = '';
      const next = { ...this._config };
      delete next.apex_config;
      this._emit(next);
      return;
    }
    try {
      const parsed = JSON.parse(rawValue);
      this._apexConfigError = '';
      this._emit({ ...this._config, apex_config: parsed });
    } catch (error) {
      this._apexConfigError = (error as Error).message;
    }
  }

  private _emit(config: ChartCardExternalConfig): void {
    this._config = config;
    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config },
        bubbles: true,
        composed: true,
      }),
    );
  }

  static styles = css`
    .wrapper {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .section {
      border: 1px solid var(--divider-color);
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .subsection {
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .subsection-title {
      font-weight: 600;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 10px;
    }

    h3 {
      margin: 0;
      font-size: 16px;
    }

    label {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 13px;
    }

    .checkbox {
      flex-direction: row;
      align-items: center;
      gap: 8px;
    }

    input,
    select,
    textarea {
      font: inherit;
      color: inherit;
      background: var(--card-background-color);
      border: 1px solid var(--divider-color);
      border-radius: 6px;
      padding: 8px;
    }

    textarea {
      min-height: 90px;
      resize: vertical;
      font-family: monospace;
    }

    .btn {
      width: fit-content;
      font: inherit;
      color: var(--primary-color);
      border: 1px solid var(--primary-color);
      background: transparent;
      border-radius: 6px;
      padding: 6px 10px;
      cursor: pointer;
    }

    .btn.danger {
      color: var(--error-color);
      border-color: var(--error-color);
    }

    .error {
      color: var(--error-color);
      font-size: 12px;
      white-space: pre-wrap;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'apexcharts-card-editor': ApexChartsCardEditor;
  }
}
