import choiceControlPlugin, { ChoiceControl } from '../src/ChoiceControl';
import { fireEvent, render, screen } from './test-utils';

describe('ChoiceControl component', () => {
  const mockResource = (label) => ({
    getLabel: () => ({
      getValue: () => label,
    }),
    id: label,
  });

  it('renders buttons for each choice option and triggers selection', () => {
    const selectChoice = vi.fn();
    render(
      <ChoiceControl
        choices={[{
          canvasId: 'canvas-1',
          canvasLabel: 'Canvas 1',
          groups: [{
            activeOptionId: 'Color',
            id: 'group-1',
            optionIds: ['Color', 'Infrared'],
            options: [
              { id: 'Color', resource: mockResource('Color'), fallbackLabel: 'Color' },
              { id: 'Infrared', resource: mockResource('Infrared'), fallbackLabel: 'Infrared' },
            ],
          }],
        }]}
        selectChoice={selectChoice}
        enabled
      />,
    );

    const nextButton = screen.getByRole('button', { name: 'Infrared' });
    fireEvent.click(nextButton);

    expect(selectChoice).toHaveBeenCalledWith('canvas-1', { Infrared: { visibility: true } });
  });
});

describe('mapStateToProps', () => {
  const manifestId = 'https://example.org/iiif/manifest';
  const canvasId = 'https://example.org/iiif/canvas/1';
  const choiceOneId = 'https://example.org/iiif/image/default/full/full/0/default.jpg';
  const choiceTwoId = 'https://example.org/iiif/image/infrared/full/full/0/default.jpg';
  const manifestJson = {
    '@context': 'http://iiif.io/api/presentation/3/context.json',
    id: manifestId,
    type: 'Manifest',
    label: { en: ['Test manifest'] },
    items: [
      {
        id: canvasId,
        type: 'Canvas',
        height: 1000,
        width: 1000,
        items: [
          {
            id: `${canvasId}/annotation-page`,
            type: 'AnnotationPage',
            items: [
              {
                id: `${canvasId}/annotation`,
                type: 'Annotation',
                motivation: 'painting',
                target: canvasId,
                body: {
                  type: 'Choice',
                  items: [
                    {
                      id: choiceOneId,
                      type: 'Image',
                      format: 'image/jpeg',
                      height: 1000,
                      width: 1000,
                      label: { en: ['Color'] },
                      service: [{
                        id: 'https://example.org/iiif/color',
                        type: 'ImageService3',
                        profile: 'level2',
                      }],
                    },
                    {
                      id: choiceTwoId,
                      type: 'Image',
                      format: 'image/jpeg',
                      height: 1000,
                      width: 1000,
                      label: { en: ['Infrared'] },
                      service: [{
                        id: 'https://example.org/iiif/infrared',
                        type: 'ImageService3',
                        profile: 'level2',
                      }],
                    },
                  ],
                },
              },
            ],
          },
        ],
      },
    ],
  };

  it('derives choice groups for canvases containing a Choice body', () => {
    const state = {
      config: {},
      manifests: {
        [manifestId]: {
          id: manifestId,
          json: manifestJson,
        },
      },
      windows: {
        window1: {
          canvasId,
          id: 'window1',
          manifestId,
        },
      },
    };

    const props = choiceControlPlugin.mapStateToProps(state, { windowId: 'window1' });

    expect(props.choices).toHaveLength(1);
    expect(props.choices[0].canvasId).toEqual(canvasId);
    expect(props.choices[0].groups[0].optionIds).toEqual([choiceOneId, choiceTwoId]);
    expect(props.choices[0].groups[0].activeOptionId).toEqual(choiceOneId);
  });
});
