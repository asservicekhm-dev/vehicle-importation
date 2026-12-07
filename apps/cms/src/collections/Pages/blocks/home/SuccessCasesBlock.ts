import type { Block } from 'payload';

export const SuccessCasesBlock: Block = {
  slug: 'success-cases-block',
  labels: { singular: 'Success cases', plural: 'Success cases sections' },
  interfaceName: 'SuccessCasesBlockFields',
  fields: [
    {
      name: 'eyebrow',
      type: 'text',
      localized: true,
      label: 'Eyebrow',
      admin: { description: 'Small uppercase label, e.g. "Наша робота".' },
    },
    {
      name: 'title',
      type: 'textarea',
      localized: true,
      required: true,
      label: 'Title',
      admin: { description: 'Main heading line. E.g. "Авто під ключ,".' },
    },
    {
      name: 'titleAccent',
      type: 'text',
      localized: true,
      label: 'Title accent',
      admin: {
        description: 'Accent fragment after the title. E.g. "які ми вже привезли".',
      },
    },
    {
      name: 'intro',
      type: 'textarea',
      localized: true,
      label: 'Intro',
    },
    {
      name: 'cases',
      type: 'array',
      label: 'Cases',
      labels: { singular: 'Case', plural: 'Cases' },
      minRows: 1,
      fields: [
        {
          name: 'title',
          type: 'text',
          localized: true,
          required: true,
          label: 'Vehicle title',
          admin: { description: 'E.g. "BMW X5" / "Renault Master".' },
        },
        {
          name: 'origin',
          type: 'select',
          required: true,
          label: 'Origin market',
          defaultValue: 'usa',
          options: [
            { label: 'USA', value: 'usa' },
            { label: 'Europe', value: 'europe' },
            { label: 'Korea', value: 'korea' },
          ],
        },
        {
          name: 'year',
          type: 'text',
          localized: true,
          label: 'Year',
        },
        {
          name: 'engine',
          type: 'text',
          localized: true,
          label: 'Engine',
          admin: { description: 'E.g. "2.2 дизель" / "2.4 petrol".' },
        },
        {
          name: 'transmission',
          type: 'text',
          localized: true,
          label: 'Transmission',
        },
        {
          name: 'mileage',
          type: 'text',
          localized: true,
          label: 'Mileage',
          admin: { description: 'E.g. "180 000 км".' },
        },
        {
          name: 'duration',
          type: 'text',
          localized: true,
          label: 'Import duration',
          admin: { description: 'Optional. E.g. "32 дні". Hidden when empty.' },
        },
        {
          name: 'images',
          type: 'array',
          label: 'Gallery',
          labels: { singular: 'Image', plural: 'Images' },
          minRows: 1,
          required: true,
          fields: [
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              required: true,
              label: 'Image',
            },
          ],
        },
      ],
    },
  ],
};
